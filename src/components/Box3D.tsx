import { useEffect, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { BoxArt, Product } from '../data/products'
import { gsap, mark3DReady, reducedMotion } from '../lib/motion'
import marbleUrl from '../assets/textures/marble.webp'
import popWhole from '../assets/textures/pop-panettone.webp'
import popSlice from '../assets/textures/pop-slice.webp'

/*
  Caixa de panetone em 3D (Three.js puro, sem react-three-fiber).
  - As faces da caixa são desenhadas num <canvas> e viram textura: dá pra trocar cor e texto por código.
  - Arrastar gira a caixa (com inércia). Parada, ela balança de leve.
  - progress (0 a 1, vindo do scroll) abre a tampa, gira a caixa e solta brilhos de dentro.
*/

const W = 1, H = 1.2, D = 0.8 // proporção da embalagem

type Props = {
  product: Product
  /** a intro liberou a tela: a caixa cai no pedestal */
  start: boolean
  /** progresso do scroll (0 a 1), atualizado pelo pai */
  progress: React.MutableRefObject<number>
  /** o que mostrar se o navegador não tiver WebGL */
  fallback: ReactNode
}

// ---------- texturas desenhadas em canvas ----------

/** carrega uma imagem; se a rede falhar, tenta de novo (até 3 vezes, esperando um pouco mais a cada vez) */
const loadImage = (src: string, tries = 3): Promise<HTMLImageElement> =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => img.decode().catch(() => {}).then(() => ok(img))
    img.onerror = fail
    img.src = src
  }).catch((e) => {
    if (tries <= 1) throw e
    return new Promise<HTMLImageElement>((r) => setTimeout(r, 600 * (4 - tries))).then(() => loadImage(src, tries - 1))
  })

/** espera no máximo ms (fonte que não chega não pode travar a pintura da caixa) */
const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<void>((r) => setTimeout(r, ms))])

// textura de granulação do papel, gerada uma vez
let grain: HTMLCanvasElement | null = null
function grainCanvas() {
  if (grain) return grain
  grain = document.createElement('canvas')
  grain.width = grain.height = 256
  const g = grain.getContext('2d')!
  const img = g.createImageData(256, 256)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 90
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return grain
}

/**
 * Desenha uma face da caixa.
 * orm = false: as cores. orm = true: o mapa de material (canal verde = aspereza, azul = metal).
 * Assim filetes, marca e nome viram "hot stamping": metálicos e brilhantes, como embalagem de verdade.
 */
function paintFace(ctx: CanvasRenderingContext2D, art: BoxArt, kind: 'front' | 'back' | 'side' | 'top', weight = '', photo?: HTMLImageElement, orm = false, print?: HTMLImageElement) {
  const { width: w, height: h } = ctx.canvas
  ctx.clearRect(0, 0, w, h)
  // se existe a arte real da embalagem (foto do Canva desentortada), ela vira a face inteira
  if (print) {
    if (orm) {
      ctx.fillStyle = 'rgb(0,95,80)' // cartão acetinado com um toque metálico
      ctx.fillRect(0, 0, w, h)
    } else ctx.drawImage(print, 0, 0, w, h)
    return
  }
  const FOIL = 'rgb(0,60,150)' // liso e meio metálico (100% metal ficava escuro)
  if (orm) {
    ctx.fillStyle = 'rgb(0,120,60)' // papel: acetinado, pouco metal
    ctx.fillRect(0, 0, w, h)
    art = { ...art, ink: FOIL }
    photo = undefined
  }

  // fundo metalizado: degradê diagonal + reflexo suave
  if (!orm) {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, art.c1)
    g.addColorStop(1, art.c2)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    const r = ctx.createRadialGradient(w * 0.35, h * 0.3, 0, w * 0.35, h * 0.3, w * 0.9)
    r.addColorStop(0, 'rgba(255,255,255,.22)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = r
    ctx.fillRect(0, 0, w, h)
    // granulação sutil do papel
    ctx.save()
    ctx.globalAlpha = 0.07
    ctx.globalCompositeOperation = 'overlay'
    ctx.fillStyle = ctx.createPattern(grainCanvas(), 'repeat')!
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  // filete duplo, igual às embalagens do Canva
  ctx.strokeStyle = art.ink
  ctx.lineWidth = w * 0.004
  ctx.strokeRect(w * 0.03, w * 0.03, w - w * 0.06, h - w * 0.06)
  ctx.lineWidth = w * 0.0015
  ctx.strokeRect(w * 0.042, w * 0.042, w - w * 0.084, h - w * 0.084)

  ctx.fillStyle = art.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  const brand = (y: number, size: number) => {
    ctx.font = `${size}px "Pinyon Script", cursive`
    ctx.fillText('Aurora', w / 2, y)
    // risquinho embaixo da marca
    ctx.beginPath()
    ctx.moveTo(w / 2 - size * 1.1, y + size * 0.22)
    ctx.quadraticCurveTo(w / 2, y + size * 0.05, w / 2 + size * 1.05, y + size * 0.26)
    ctx.lineWidth = size * 0.05
    ctx.strokeStyle = art.ink
    ctx.stroke()
  }

  if (kind === 'front') {
    brand(h * 0.2, w * 0.15)
    if (photo) {
      const pw = w * 0.8
      const ph = (photo.height / photo.width) * pw
      ctx.drawImage(photo, (w - pw) / 2, h * 0.255, pw, ph)
    }
    // nome do produto: diminui a fonte até caber
    let size = w * 0.13
    ctx.font = `${size}px Anton, Impact, sans-serif`
    while (ctx.measureText(art.label).width > w * 0.82) {
      size -= 2
      ctx.font = `${size}px Anton, Impact, sans-serif`
    }
    ctx.fillStyle = art.ink
    ctx.fillText(art.label, w / 2, h * 0.865)
    ctx.font = `600 ${w * 0.035}px Manrope, sans-serif`
    ctx.fillText(weight, w / 2, h * 0.925)
  } else if (kind === 'back') {
    brand(h * 0.3, w * 0.16)
    ctx.font = `600 ${w * 0.038}px Manrope, sans-serif`
    ctx.fillText('Fermentação natural · 36 horas', w / 2, h * 0.5)
    ctx.fillText('Feito à mão em Minas Gerais', w / 2, h * 0.56)
    ctx.font = `italic 500 ${w * 0.05}px Fraunces, Georgia, serif`
    ctx.fillText('Natal 2026', w / 2, h * 0.72)
  } else if (kind === 'side') {
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.font = `${w * 0.2}px "Pinyon Script", cursive`
    ctx.textBaseline = 'middle'
    ctx.fillText('Aurora', 0, 0)
    ctx.restore()
  } else {
    // tampa: ilhoses dourados onde a alça encaixa
    for (const x of [0.32, 0.68]) {
      ctx.beginPath()
      ctx.arc(w * x, h / 2, w * 0.028, 0, Math.PI * 2)
      ctx.fillStyle = '#e8c062'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(w * x, h / 2, w * 0.014, 0, Math.PI * 2)
      ctx.fillStyle = '#3a2208'
      ctx.fill()
    }
  }
}

function canvasTexture(width: number, height: number) {
  const cv = document.createElement('canvas')
  cv.width = width
  cv.height = height
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return { ctx: cv.getContext('2d')!, tex }
}

/** mancha escura radial, usada como sombra de contato (mais leve que shadow map) */
function blobTexture(strength = 0.6) {
  const { ctx, tex } = canvasTexture(256, 256)
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, `rgba(0,0,0,${strength})`)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  tex.needsUpdate = true
  return tex
}

// ---------- componente ----------

export default function Box3D({ product, start, progress, fallback }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const anim = useRef({ drop: reducedMotion ? 0 : 3.2, ped: reducedMotion ? 1 : 0.001 })
  const [failed, setFailed] = useState(false)
  const [hint, setHint] = useState(true)
  const art = product.box

  // cena
  useEffect(() => {
    const el = wrap.current
    if (!el || !art) return

    let renderer: THREE.WebGLRenderer
    try {
      // antialias sempre: sem ele as bordas do pedestal e da caixa ficavam serrilhadas no celular
      // celular: antialias pra borda não serrilhar; PC com tela retina não precisa (e custa caro)
      renderer = new THREE.WebGLRenderer({ antialias: innerWidth < 700 || devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' })
    } catch {
      setFailed(true)
      return
    }
    // Qualidade: começa em 1.75x e mede o aparelho UMA vez, logo no início (enquanto a intro
    // ainda cobre a tela). Depois disso a resolução fica fixa: trocar o tamanho do canvas
    // no meio da animação é o que dava os engasgos.
    let pixelRatio = Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 1.5)
    renderer.setPixelRatio(pixelRatio)
    // Neutral mantém o dourado saturado (o ACES deixava a caixa desbotada)
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab'
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.9

    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50)

    // luzes: chave quente, contorno vermelho e preenchimento
    scene.add(new THREE.AmbientLight('#ffe9d6', 0.35))
    const key = new THREE.DirectionalLight('#ffe2b0', 2.4)
    key.position.set(3, 5, 4)
    const rim = new THREE.DirectionalLight('#ff3355', 3)
    rim.position.set(-4, 2.5, -3)
    const fill = new THREE.DirectionalLight('#ffb070', 0.7)
    fill.position.set(-3, 1, 4)
    scene.add(key, rim, fill)

    const disposables: { dispose: () => void }[] = [pmrem, scene.environment!]
    const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x)

    // ----- pedestal de mármore com aros dourados -----
    const pedestal = new THREE.Group()
    const R = 0.98, PH = 0.34
    const gold = track(new THREE.MeshStandardMaterial({ color: '#e2b24c', metalness: 1, roughness: 0.22 }))
    const marbleSide = track(new THREE.TextureLoader().load(marbleUrl))
    marbleSide.colorSpace = THREE.SRGBColorSpace
    marbleSide.wrapS = THREE.MirroredRepeatWrapping
    marbleSide.repeat.set(3, 1)
    const marbleTop = track(new THREE.TextureLoader().load(marbleUrl))
    marbleTop.colorSpace = THREE.SRGBColorSpace
    marbleTop.wrapS = marbleTop.wrapT = THREE.MirroredRepeatWrapping
    marbleTop.repeat.set(1.4, 3.5)
    const marble = (map: THREE.Texture) => track(new THREE.MeshPhysicalMaterial({ map, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 }))
    const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(R, R, PH, 96)), [marble(marbleSide), marble(marbleTop), track(new THREE.MeshStandardMaterial({ color: '#0b0909' }))])
    cyl.position.y = -PH / 2
    const ringGeo = track(new THREE.TorusGeometry(R + 0.004, 0.026, 18, 160))
    const ringTop = new THREE.Mesh(ringGeo, gold)
    ringTop.rotation.x = Math.PI / 2
    const ringBottom = ringTop.clone()
    ringBottom.position.y = -PH
    const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 1.4)), track(new THREE.MeshBasicMaterial({ map: track(blobTexture(0.75)), transparent: true, depthWrite: false })))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -PH - 0.03
    pedestal.add(cyl, ringTop, ringBottom, floor)
    scene.add(pedestal)

    // ----- caixa -----
    const boxRoot = new THREE.Group() // gira com arrastar/scroll
    boxRoot.scale.setScalar(1.14)
    const box = new THREE.Group() // cai na entrada
    boxRoot.add(box)
    scene.add(boxRoot)

    const faces = {
      front: { c: canvasTexture(1024, 1229), m: canvasTexture(1024, 1229) },
      back: { c: canvasTexture(1024, 1229), m: canvasTexture(1024, 1229) },
      side: { c: canvasTexture(683, 1024), m: canvasTexture(683, 1024) }, // D:H = 0.8:1.2
      top: { c: canvasTexture(1024, 820), m: canvasTexture(1024, 820) },
    }
    const textures = Object.values(faces).flatMap((f) => [f.c, f.m])
    textures.forEach((t) => track(t.tex))
    Object.values(faces).forEach((f) => (f.m.tex.colorSpace = THREE.NoColorSpace))

    // roughness/metalness = 1 porque o valor real vem do mapa (hot stamping)
    const paper = (f: (typeof faces)['front']) =>
      track(new THREE.MeshPhysicalMaterial({ map: f.c.tex, roughnessMap: f.m.tex, metalnessMap: f.m.tex, roughness: 1, metalness: 1, clearcoat: 0.35, clearcoatRoughness: 0.35 }))
    // interior: dourado que brilha quando a tampa abre
    const glow = canvasTexture(512, 512)
    const gg = glow.ctx.createRadialGradient(256, 256, 20, 256, 256, 300)
    gg.addColorStop(0, '#fff3c4')
    gg.addColorStop(0.5, '#f2b640')
    gg.addColorStop(1, '#6b3a08')
    glow.ctx.fillStyle = gg
    glow.ctx.fillRect(0, 0, 512, 512)
    track(glow.tex)
    const inside = track(new THREE.MeshBasicMaterial({ map: glow.tex }))

    const sideMat = paper(faces.side)
    // ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z (cantos levemente arredondados)
    const body = new THREE.Mesh(track(new RoundedBoxGeometry(W, H, D, 4, 0.012)), [sideMat, sideMat, inside, track(new THREE.MeshStandardMaterial({ color: art.c2 })), paper(faces.front), paper(faces.back)])
    body.position.y = H / 2
    box.add(body)

    // tampa presa pela aresta de trás (o pivô fica na dobradiça)
    const hinge = new THREE.Group()
    hinge.position.set(0, H, -D / 2)
    const edge = track(new THREE.MeshStandardMaterial({ color: art.c2, metalness: 0.35, roughness: 0.35 }))
    const lid = new THREE.Mesh(track(new THREE.BoxGeometry(W + 0.012, 0.018, D + 0.012)), [edge, edge, paper(faces.top), inside, edge, edge])
    lid.position.set(0, 0.009, D / 2)
    hinge.add(lid)
    box.add(hinge)

    // ----- alça de fita de cetim -----
    // Malha feita à mão: uma faixa que segue o arco e TORCE de leve ao longo do caminho,
    // então o brilho do cetim corre pela fita quando a caixa gira (como na foto da embalagem).
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.19, -0.004, 0.02),
      new THREE.Vector3(-0.205, 0.14, 0.03),
      new THREE.Vector3(-0.15, 0.31, 0.015),
      new THREE.Vector3(0, 0.395, -0.01),
      new THREE.Vector3(0.15, 0.31, -0.03),
      new THREE.Vector3(0.205, 0.14, -0.03),
      new THREE.Vector3(0.19, -0.004, -0.02),
    ])
    const SEG = 120, HALF = 0.05
    const verts: number[] = [], uvs: number[] = [], idx: number[] = []
    const frames = curve.computeFrenetFrames(SEG, false)
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG
      const p = curve.getPointAt(t)
      // largura aponta para a frente (z), com torção que vai e volta
      const twist = Math.sin(t * Math.PI * 2) * 0.45
      const dir = frames.binormals[i].clone().applyAxisAngle(frames.tangents[i], twist).normalize()
      // a fita afina um pouco nas pontas, onde entra no ilhós
      const w = HALF * (0.75 + 0.25 * Math.sin(t * Math.PI))
      verts.push(p.x - dir.x * w, p.y - dir.y * w, p.z - dir.z * w, p.x + dir.x * w, p.y + dir.y * w, p.z + dir.z * w)
      uvs.push(0, t, 1, t)
      if (i < SEG) {
        const k = i * 2
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
      }
    }
    const ribbonGeo = track(new THREE.BufferGeometry())
    ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    ribbonGeo.setIndex(idx)
    ribbonGeo.computeVertexNormals()

    // textura do cetim: fios no sentido do comprimento, bordas costuradas e reflexo no meio
    const satin = canvasTexture(128, 1024)
    {
      const c = satin.ctx
      c.fillStyle = art.ribbon
      c.fillRect(0, 0, 128, 1024)
      // reflexos do cetim "pintados" ao longo da fita: faixas claras que acompanham as curvas
      const along = c.createLinearGradient(0, 0, 0, 1024)
      ;[[0, 0.35], [0.12, 0], [0.3, 0.32], [0.45, 0.05], [0.55, 0.38], [0.72, 0], [0.88, 0.3], [1, 0.1]].forEach(([o, a]) =>
        along.addColorStop(o, `rgba(255,235,225,${a})`),
      )
      c.globalCompositeOperation = 'screen'
      c.fillStyle = along
      c.fillRect(0, 0, 128, 1024)
      c.globalCompositeOperation = 'source-over'
      const across = c.createLinearGradient(0, 0, 128, 0)
      across.addColorStop(0, 'rgba(0,0,0,.45)')
      across.addColorStop(0.18, 'rgba(0,0,0,0)')
      across.addColorStop(0.5, 'rgba(255,255,255,.18)')
      across.addColorStop(0.82, 'rgba(0,0,0,0)')
      across.addColorStop(1, 'rgba(0,0,0,.45)')
      c.fillStyle = across
      c.fillRect(0, 0, 128, 1024)
      for (let x = 0; x < 128; x += 2) {
        c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.07})`
        c.fillRect(x, 0, 1, 1024)
      }
      // costura das bordas (o "ourela" da fita de cetim)
      c.fillStyle = 'rgba(255,255,255,.28)'
      c.fillRect(7, 0, 2, 1024)
      c.fillRect(119, 0, 2, 1024)
      satin.tex.needsUpdate = true
    }
    track(satin.tex)
    const ribbon = new THREE.Mesh(
      ribbonGeo,
      // material simples e previsível: o brilho do cetim já vem desenhado na textura
      track(new THREE.MeshStandardMaterial({ map: satin.tex, roughness: 0.42, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.35 })),
    )
    ribbon.position.set(0, 0.009, 0)

    // Se existe a alça recortada da foto do Canva, ela substitui a fita 3D:
    // um plano com a imagem, que gira para ficar sempre de frente pra câmera (billboard).
    const handleBoard = new THREE.Group()
    const EYE = art.handle ? 0.233 : 0.19 // distância dos ilhoses ao centro (medida na foto)
    if (art.handle) {
      // carrega com nova tentativa se a rede falhar (o TextureLoader desistia na 1ª falha)
      const tex = track(new THREE.Texture())
      loadImage(art.handle).then((img) => { tex.image = img; tex.needsUpdate = true }).catch(() => {})
      tex.colorSpace = THREE.SRGBColorSpace
      const HW = 720 / 1114, HH = 352 / 1114 // tamanho da alça em relação à frente da caixa (pixels da foto)
      const board = new THREE.Mesh(
        track(new THREE.PlaneGeometry(HW, HH)),
        track(new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide, roughness: 0.5, envMapIntensity: 0.4 })),
      )
      board.position.y = HH / 2 - 0.01
      handleBoard.add(board)
      handleBoard.position.y = 0.009
      lid.add(handleBoard)
    } else lid.add(ribbon)
    const eyelet = track(new THREE.TorusGeometry(0.036, 0.011, 12, 40))
    for (const [x, z] of [[-EYE, art.handle ? 0 : 0.02], [EYE, art.handle ? 0 : -0.02]]) {
      const e = new THREE.Mesh(eyelet, gold)
      e.rotation.x = Math.PI / 2
      e.position.set(x, 0.011, z)
      lid.add(e)
    }

    // sombra da caixa em cima do pedestal
    const contact = new THREE.Mesh(track(new THREE.PlaneGeometry(W * 1.7, D * 1.9)), track(new THREE.MeshBasicMaterial({ map: track(blobTexture(0.85)), transparent: true, depthWrite: false })))
    contact.rotation.x = -Math.PI / 2
    contact.position.y = 0.002
    boxRoot.add(contact)

    // ----- panetone que sai da caixa quando a tampa abre -----
    // Dois planos com foto (sempre de frente pra câmera). Começam escondidos dentro da caixa:
    // a "tampa interna" (face de cima do corpo) e as paredes cobrem a parte que ainda está lá dentro.
    const popMat = (url: string) => {
      const t = track(new THREE.TextureLoader().load(url))
      t.colorSpace = THREE.SRGBColorSpace
      return track(new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.1, roughness: 0.6, envMapIntensity: 0.35, side: THREE.DoubleSide }))
    }
    const WHOLE_W = 0.74, WHOLE_H = WHOLE_W * (640 / 530)
    const SLICE_W = 0.36, SLICE_H = SLICE_W * (560 / 436)
    const whole = new THREE.Group()
    whole.add(new THREE.Mesh(track(new THREE.PlaneGeometry(WHOLE_W, WHOLE_H)), popMat(popWhole)))
    const slice = new THREE.Group()
    slice.add(new THREE.Mesh(track(new THREE.PlaneGeometry(SLICE_W, SLICE_H)), popMat(popSlice)))
    whole.visible = slice.visible = false
    box.add(whole, slice)

    // luz e brilhos que saem da caixa aberta
    const innerLight = new THREE.PointLight('#ffc860', 0, 3, 1.5)
    innerLight.position.set(0, H + 0.15, 0)
    box.add(innerLight)
    const spark = canvasTexture(64, 64)
    const sg = spark.ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    sg.addColorStop(0, 'rgba(255,240,200,1)')
    sg.addColorStop(0.3, 'rgba(255,200,90,.8)')
    sg.addColorStop(1, 'rgba(255,180,60,0)')
    spark.ctx.fillStyle = sg
    spark.ctx.fillRect(0, 0, 64, 64)
    track(spark.tex)
    const N = 90
    const seeds = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * W * 0.8, z: (Math.random() - 0.5) * D * 0.8, s: 0.3 + Math.random() * 0.7, o: Math.random() }))
    const sparkGeo = track(new THREE.BufferGeometry())
    const pos = new Float32Array(N * 3)
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const sparkMat = track(new THREE.PointsMaterial({ map: spark.tex, size: 0.07, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
    const sparks = new THREE.Points(sparkGeo, sparkMat)
    box.add(sparks)

    // ----- enfeites: bolas de vidro e estrela dourada penduradas -----
    const ornaments: { g: THREE.Group; phase: number; swing: number; spin: number }[] = []
    const string = track(new THREE.MeshBasicMaterial({ color: '#d9b25a' }))
    const ball = (color: string, metal: number, r: number, x: number, y: number, z: number, len: number) => {
      const pivot = new THREE.Group() // ponto onde o fio está preso
      pivot.position.set(x, y + len, z)
      const g = new THREE.Group()
      g.position.y = -len
      const glass = new THREE.Mesh(
        track(new THREE.SphereGeometry(r, 32, 20)),
        track(new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 })),
      )
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(r * 0.26, r * 0.3, r * 0.28, 24)), gold)
      cap.position.y = r * 1.0
      const loop = new THREE.Mesh(track(new THREE.TorusGeometry(r * 0.12, r * 0.03, 8, 24)), gold)
      loop.position.y = r * 1.22
      const line = new THREE.Mesh(track(new THREE.CylinderGeometry(0.004, 0.004, len, 6)), string)
      line.position.y = r * 1.3 + len / 2
      g.add(glass, cap, loop, line)
      pivot.add(g)
      scene.add(pivot)
      ornaments.push({ g: pivot, phase: Math.random() * 6, swing: 0.06 + Math.random() * 0.04, spin: 0 })
    }
    ball('#b3001b', 0.35, 0.17, -0.92, 1.55, 0.35, 1.2)
    ball('#f0c35a', 1, 0.13, 0.9, 1.28, 0.25, 1.4)
    ball('#7d0016', 0.35, 0.09, 0.82, 1.85, -0.35, 1)
    ball('#f0c35a', 1, 0.07, -0.7, 2.0, -0.4, 0.8)
    // estrela dourada extrudada, girando devagar
    const shape = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const rr = i % 2 ? 0.055 : 0.13
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr
      if (i) shape.lineTo(px, py)
      else shape.moveTo(px, py)
    }
    const starGeo = track(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3 }))
    starGeo.center()
    const star = new THREE.Mesh(starGeo, gold)
    const starPivot = new THREE.Group()
    starPivot.position.set(-0.95, 0.55, 0.45)
    starPivot.add(star)
    scene.add(starPivot)
    ornaments.push({ g: starPivot, phase: 1.3, swing: 0, spin: 0.6 })

    // câmera acompanha o mouse de leve (parallax)
    const look = { x: 0, y: 0 }
    const onMouse = (e: PointerEvent) => {
      look.x = (e.clientX / innerWidth - 0.5) * 2
      look.y = (e.clientY / innerHeight - 0.5) * 2
    }
    if (!reducedMotion) addEventListener('pointermove', onMouse)

    // desenha as faces; redesenha quando as fontes do Google carregarem
    let photo: HTMLImageElement | undefined
    let frontImg: HTMLImageElement | undefined
    let sideImg: HTMLImageElement | undefined
    const paintAll = () => {
      for (const orm of [false, true]) {
        const k = orm ? 'm' : 'c'
        paintFace(faces.front[k].ctx, art, 'front', product.weight, photo, orm, frontImg)
        paintFace(faces.back[k].ctx, art, 'back', '', undefined, orm, frontImg)
        paintFace(faces.side[k].ctx, art, 'side', '', undefined, orm, sideImg)
        paintFace(faces.top[k].ctx, art, 'top', '', undefined, orm)
      }
      textures.forEach((t) => (t.tex.needsUpdate = true))
    }
    // Pinta UMA vez, antes da intro começar: repintar e reenviar as 8 texturas grandes
    // para a placa de vídeo no meio da animação era o que fazia o hero engasgar.
    // Pinta logo o dourado (a caixa nunca fica preta) e espera a arte por até 2,5 s.
    let alive = true
    let painted = false
    let paintedLate = false
    const imgs = [
      // a foto recortada só é usada quando não existe a arte da frente
      art.front ? loadImage(art.front).then((img) => void (frontImg = img)) : loadImage(art.photo).then((img) => void (photo = img)),
      art.side ? loadImage(art.side).then((img) => void (sideImg = img)) : Promise.resolve(),
    ]
    const fonts = Promise.allSettled([
      document.fonts.load('80px "Pinyon Script"'),
      document.fonts.load('80px Anton'),
      document.fonts.load('600 30px Manrope'),
      document.fonts.load('italic 500 30px Fraunces'),
    ])
    let artDone = false
    const allArt = Promise.allSettled([...imgs, fonts]).then(() => void (artDone = true))
    const artReady = within(allArt, 2500).then(() => {
      if (!alive) return
      paintAll()
      painted = true
      paintedLate = artDone // a arte já estava completa: não precisa repintar depois
    })
    // rede muito lenta: se a arte só chegar depois, repinta uma única vez quando tudo terminar
    allArt.then(() => {
      if (alive && painted && !paintedLate) {
        paintedLate = true
        paintAll()
      }
    })

    // ----- tamanho da tela -----
    const base = new THREE.Vector3()
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      // afasta a câmera em telas estreitas para o pedestal caber
      const dist = Math.max(5.9, 1.25 / (Math.tan(THREE.MathUtils.degToRad(14)) * camera.aspect))
      base.set(0, dist * 0.26, dist)
      camera.position.copy(base)
      camera.lookAt(0, 0.7, 0)
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(fit)
    // o resize do WebGL é pesado: fica para o próximo quadro (ver "montagem em etapas" abaixo)

    // ----- arrastar para girar (com inércia) -----
    let user = 0, vel = 0, dragging = false, lastX = 0
    const canvas = renderer.domElement
    const down = (e: PointerEvent) => {
      dragging = true
      lastX = e.clientX
      vel = 0
      canvas.style.cursor = 'grabbing'
      canvas.setPointerCapture(e.pointerId)
      setHint(false)
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      vel = dx * 0.012
      user += vel
    }
    const up = () => {
      dragging = false
      canvas.style.cursor = 'grab'
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)

    // ----- loop -----
    let visible = true, raf = 0, open = 0
    let lastFrame = 0, frameSum = 0, frameCount = 0, warm = 0, measured = reducedMotion
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(el)
    const clock = new THREE.Clock()
    const smooth = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
      return t * t * (3 - 2 * t)
    }

    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!visible) {
        lastFrame = 0 // fora da tela: não mede
        return
      }
      const t = clock.getElapsedTime()
      if (!dragging) {
        user += vel
        vel *= 0.94
      }
      const p = progress.current
      // a tampa segue o scroll com um pouco de suavidade
      open += (smooth(0.08, 0.6, p) - open) * 0.12
      const sway = reducedMotion ? 0 : Math.sin(t * 0.6) * 0.22

      boxRoot.rotation.y = -0.5 + user + sway + p * 1.1
      box.position.y = anim.current.drop + p * 0.12
      box.rotation.z = anim.current.drop * 0.15
      pedestal.scale.setScalar(anim.current.ped)
      hinge.rotation.x = -open * 1.95
      handleBoard.rotation.y = -boxRoot.rotation.y // a alça da foto fica sempre de frente

      ornaments.forEach((o) => {
        o.g.rotation.z = reducedMotion ? 0 : Math.sin(t * 1.1 + o.phase) * o.swing
        if (o.spin) {
          o.g.rotation.y = t * o.spin
          o.g.position.y = 0.55 + (reducedMotion ? 0 : Math.sin(t * 1.4) * 0.04)
        }
        o.g.scale.setScalar(anim.current.ped)
      })
      // ao abrir, a câmera se afasta e mira mais alto: tampa aberta, panetone e fatia cabem inteiros no quadro
      const zoom = 1 + open * 0.42
      camera.position.x += (base.x * zoom + look.x * 0.35 - camera.position.x) * 0.08
      camera.position.y += (base.y * zoom - look.y * 0.2 - camera.position.y) * 0.08
      camera.position.z += (base.z * zoom - camera.position.z) * 0.08
      camera.lookAt(0, 0.7 + open * 0.55, 0)

      // o panetone sobe depois que a tampa já abriu um pouco; a fatia se solta por último
      const rise = smooth(0.35, 1, open)
      const cut = smooth(0.65, 1, open)
      whole.visible = rise > 0.001
      slice.visible = cut > 0.001
      const face = -boxRoot.rotation.y // fica de frente pra câmera
      whole.rotation.y = face
      whole.position.set(0, H - WHOLE_H / 2 - 0.02 + rise * WHOLE_H * 0.78, 0)
      slice.rotation.set(0, face, -0.35 * cut)
      slice.position.set(0.12 + cut * 0.46, H + cut * 0.3 - SLICE_H * 0.3 * (1 - cut), 0.1 + cut * 0.35)
      slice.scale.setScalar(0.7 + cut * 0.3)

      innerLight.intensity = open * 6
      inside.color.setScalar(0.3 + open * 0.7) // o dourado de dentro acende ao abrir
      sparkMat.opacity = Math.min(1, open * 1.4)
      seeds.forEach((s, i) => {
        const life = (t * 0.25 * s.s + s.o) % 1
        pos[i * 3] = s.x * (1 + life * 0.6)
        pos[i * 3 + 1] = H + life * 1.1 * open
        pos[i * 3 + 2] = s.z * (1 + life * 0.6)
      })
      sparkGeo.attributes.position.needsUpdate = true

      renderer.render(scene, camera)
      if (!measured) {
        const now = performance.now()
        // ignora os primeiros quadros (o celular ainda está preparando os shaders)
        if (lastFrame && ++warm > 15) {
          const dt = now - lastFrame
          if (dt < 200) { frameSum += dt; frameCount++ }
          if (frameCount >= 45) {
            measured = true
            const avg = frameSum / frameCount
            const target = avg <= 20 ? pixelRatio : avg <= 28 ? Math.min(pixelRatio, 1.4) : Math.min(pixelRatio, 1.1)
            if (target !== pixelRatio) {
              pixelRatio = target
              renderer.setPixelRatio(pixelRatio)
              fit()
            }
          }
        }
        lastFrame = now
      }
    }
    // montagem em etapas: cada passo pesado roda num quadro diferente,
    // para a animação da intro não "engasgar" com um bloco grande de trabalho
    let disposed = false
    const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
    ;(async () => {
      await nextFrame()
      if (disposed) return
      fit() // aloca o buffer do WebGL no tamanho certo
      ro.observe(el)
      await nextFrame()
      if (disposed) return
      await renderer.compileAsync(scene, camera).catch(() => {}) // shaders em paralelo, quando o navegador permite
      await nextFrame()
      if (disposed) return
      await artReady // a arte já pintada (ou o dourado, se a rede estiver lenta demais)
      if (disposed) return
      textures.forEach((t) => renderer.initTexture(t.tex)) // envia as texturas para a placa de vídeo antes do 1º quadro
      await nextFrame()
      if (disposed) return
      tick()
      // avisa a intro que o 3D está pronto: ela só começa depois disso, então nada pesado roda durante a animação
      mark3DReady()
    })()

    return () => {
      disposed = true
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      removeEventListener('pointermove', onMouse)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      canvas.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [art, progress])

  // entrada: a caixa cai quicando e o pedestal cresce
  useEffect(() => {
    if (!start || reducedMotion) return
    gsap.to(anim.current, { ped: 1, duration: 0.8, ease: 'back.out(1.8)' })
    gsap.to(anim.current, { drop: 0, duration: 1.3, delay: 0.15, ease: 'bounce.out' })
  }, [start])

  useEffect(() => {
    if (failed || !art) mark3DReady()
  }, [failed, art])

  if (failed || !art) return <>{fallback}</>

  return (
    <div className="relative aspect-[5/6] w-full">
      <div ref={wrap} role="img" aria-label={`Caixa 3D do ${product.name}. Arraste para girar.`} className="absolute inset-0" />
      <span
        aria-hidden="true"
        className={`rec-hide pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-[13px] font-semibold whitespace-nowrap text-cream/90 transition-opacity duration-500 ${hint ? 'opacity-100' : 'opacity-0'}`}
      >
        ⟲ Arraste para girar
      </span>
    </div>
  )
}
