import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { byId, products } from '../data/products'
import { brl, gsap, reducedMotion, useGSAP } from '../lib/motion'
import { useCart } from '../context/CartContext'
import { chime, isMuted, paper as paperSound, pop, setMuted } from '../lib/sfx'
import { SectionHead } from './Sections'
import bow from '../assets/gift/bow.webp'
import ribbonV from '../assets/gift/ribbon.webp'
import ribbonH from '../assets/gift/ribbon-h.webp'
import paperVermelho from '../assets/gift/paper-vermelho.webp'
import paperDourado from '../assets/gift/paper-dourado.webp'
import paperVerde from '../assets/gift/paper-verde.webp'
import swatchVermelho from '../assets/gift/swatch-vermelho.webp'
import swatchDourado from '../assets/gift/swatch-dourado.webp'
import swatchVerde from '../assets/gift/swatch-verde.webp'

const SIZES = {
  P: { slots: 4, cols: 2, label: 'Caixa P' },
  M: { slots: 6, cols: 3, label: 'Caixa M' },
  G: { slots: 9, cols: 3, label: 'Caixa G' },
} as const
type Size = keyof typeof SIZES

const PAPERS = [
  { name: 'Vermelho', a: '#a3121f', img: paperVermelho, swatch: swatchVermelho },
  { name: 'Dourado', a: '#cda03e', img: paperDourado, swatch: swatchDourado },
  { name: 'Verde pinho', a: '#1d5a3d', img: paperVerde, swatch: swatchVerde },
]

const TIERS = [
  { items: 4, off: 0.05 },
  { items: 6, off: 0.1 },
  { items: 9, off: 0.15 },
]
/** quanto mais cheia a caixa, maior o desconto */
const discountFor = (count: number) => [...TIERS].reverse().find((t) => count >= t.items)?.off ?? 0

/** cada panetone na caixa tem um uid próprio: o React e as animações nunca confundem dois itens */
type Slot = { uid: number; id: string }
let nextUid = 0
const slot = (id: string): Slot => ({ uid: nextUid++, id })

export default function KitBuilder() {
  const root = useRef<HTMLElement>(null)
  const { addKit: addKitToCart, toast } = useCart()
  const [size, setSize] = useState<Size>('M')
  const [items, setItems] = useState<Slot[]>(() => ['classico', 'choco', 'frutas', 'zero'].map(slot))
  // enquanto um item sai da caixa (animação), novos cliques de remover são ignorados
  const removing = useRef(false)
  const [paper, setPaper] = useState(0)
  const [msg, setMsg] = useState('Que a ceia de vocês seja doce. Com carinho, Ana.')
  const [closed, setClosed] = useState(false)
  const [sound, setSound] = useState(!isMuted())
  // seletor que abre ao tocar num espaço vazio ("+") da caixa
  const [picking, setPicking] = useState(false)
  const lastAdded = useRef<number | null>(null)

  const S = SIZES[size]
  const pp = PAPERS[paper]
  const subtotal = items.reduce((sum, it) => sum + byId[it.id].price, 0)
  const off = discountFor(items.length)
  const full = items.length >= S.slots

  useGSAP(() => {
    if (reducedMotion) return
    gsap.from('.kgrid > *', { y: 40, opacity: 0, stagger: 0.07, duration: 0.55, ease: 'power3.out', scrollTrigger: { trigger: '.kgrid', start: 'top 95%' } })
  }, { scope: root })

  // panetone novo "pula" para dentro da caixa (roda quando a lista muda; o índice vem do ref)
  useLayoutEffect(() => {
    const i = lastAdded.current
    lastAdded.current = null
    if (i == null || reducedMotion) return
    const el = root.current!.querySelectorAll('.slot img')[i]
    if (el) gsap.fromTo(el, { scale: 0, rotate: -30 }, { scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(2.2)' })
  }, [items])

  // embrulho: o papel desce, as fitas cruzam e o laço aparece
  useLayoutEffect(() => {
    if (!closed || reducedMotion) return
    const q = gsap.utils.selector(root)
    gsap.timeline()
      .fromTo(q('.wrapper'), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.7, ease: 'power3.inOut' })
      .fromTo(q('.ribbon-v'), { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: 'power2.out' }, 0.5)
      .fromTo(q('.ribbon-h'), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power2.out' }, 0.6)
      .fromTo(q('.bow'), { scale: 0, rotate: -40, yPercent: -20 }, { scale: 1, rotate: 0, yPercent: 14, duration: 0.9, ease: 'elastic.out(1,.5)' }, 0.9)
  }, [closed])

  const put = (id: string) => {
    if (full || closed) return
    lastAdded.current = items.length
    // atualização funcional + checagem de espaço: dois cliques rápidos nunca passam do limite
    setItems((list) => (list.length >= SIZES[size].slots ? list : [...list, slot(id)]))
    pop()
    if (items.length + 1 >= S.slots) setPicking(false) // encheu: o seletor não deve voltar sozinho depois
  }

  // o seletor fecha com Esc; e some sozinho se a caixa encher ou for fechada
  useEffect(() => {
    if (!picking) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPicking(false)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [picking])
  useLayoutEffect(() => {
    if (!picking || reducedMotion) return
    const q = gsap.utils.selector(root)
    gsap.fromTo(q('.picker'), { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.6)' })
    gsap.from(q('.picker-item'), { y: 14, opacity: 0, stagger: 0.03, duration: 0.3, delay: 0.08, ease: 'power2.out' })
  }, [picking])
  const remove = (uid: number, el: Element) => {
    if (closed || removing.current) return
    // remove pelo uid (não pela posição): se a lista mudar durante a animação, sai o item certo
    const done = () => {
      removing.current = false
      setItems((list) => list.filter((it) => it.uid !== uid))
    }
    if (reducedMotion) return done()
    removing.current = true
    gsap.to(el, { scale: 0, rotate: 30, duration: 0.25, ease: 'power2.in', onComplete: done })
  }
  const changeSize = (k: Size) => {
    if (items.length > SIZES[k].slots) {
      setItems((list) => list.slice(0, SIZES[k].slots))
      toast('Alguns itens não couberam e voltaram para a prateleira')
    }
    setSize(k)
    setClosed(false)
  }
  const toggleClose = () => {
    setPicking(false)
    if (!items.length) return toast('Coloque pelo menos um panetone na caixa')
    if (!closed) {
      paperSound() // papel embrulhando
      setTimeout(chime, 950) // sininho quando o laço cai
    } else paperSound(0.4)
    setClosed(!closed)
  }
  const addKit = () => {
    if (!items.length) return toast('Sua caixa está vazia')
    setClosed(true)
    addKitToCart({ size: S.label, items: items.map((it) => it.id), paper: pp.name, message: msg.trim(), discount: off }, root.current!.querySelector('.gift'))
  }

  return (
    <section
      id="kit"
      ref={root}
      className="band [background:radial-gradient(70%_50%_at_50%_0%,#8a1530,transparent_70%),linear-gradient(#4a0b1c,#2b0510)]"
    >
      <div className="mx-auto max-w-[1240px]">
        <SectionHead title="Monte seu" accent="kit de Natal" text="Escolha a caixa, encha com o que a sua família mais gosta e escreva o cartão. Quanto mais cheia, maior o desconto." />

        <div className="kgrid grid grid-cols-1 items-start gap-5 [grid-template-areas:'box'_'pick'_'ctrl'] sm:grid-cols-2 sm:[grid-template-areas:'box_box'_'ctrl_pick'] lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.35fr)_minmax(0,.95fr)] lg:[grid-template-areas:'ctrl_box_pick']">
          {/* controles */}
          <div className="grid gap-4 [grid-area:ctrl]">
            <div className="panel">
              <h4 className="mb-2.5 text-sm font-extrabold text-gold">Tamanho da caixa</h4>
              <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
                {(Object.keys(SIZES) as Size[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={k === size}
                    onClick={() => changeSize(k)}
                    className={`flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-xl px-2 py-2 text-center text-[15px] font-semibold lg:flex-row lg:justify-between lg:px-3.5 lg:text-left ${k === size ? 'bg-gold text-ink' : 'bg-cream/6'}`}
                  >
                    {SIZES[k].label}
                    <small className={`text-[13px] font-normal ${k === size ? 'text-[#5a1a1a]' : 'text-mute'}`}>{SIZES[k].slots} espaços</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="panel">
              <h4 className="mb-2.5 text-sm font-extrabold text-gold">Papel de presente</h4>
              <div className="flex flex-wrap items-center gap-2.5">
                {PAPERS.map((x, j) => (
                  <button
                    key={x.name}
                    type="button"
                    aria-pressed={j === paper}
                    aria-label={x.name}
                    onClick={() => setPaper(j)}
                    className={`size-11 cursor-pointer rounded-full border-[3px] shadow-[0_0_0_1px_rgba(255,226,196,.16)] ${j === paper ? 'border-cream' : 'border-transparent'}`}
                    style={{ background: `url(${x.swatch}) center / cover` }}
                  />
                ))}
                <span className="font-serif text-gold italic">{pp.name}</span>
              </div>
            </div>
            <div className="panel">
              <h4 className="mb-2.5 text-sm font-extrabold text-gold"><label htmlFor="msg">Cartão</label></h4>
              <textarea
                id="msg"
                maxLength={140}
                value={msg}
                onChange={(e) => setMsg(e.target.value)}
                className="min-h-24 w-full resize-y rounded-xl border border-cream/15 bg-cream/6 px-3 py-2.5 text-base leading-snug"
              />
            </div>
          </div>

          {/* a caixa */}
          <div className="grid gap-4 [grid-area:box]">
            <div className="relative rounded-[22px] p-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,.7)]" style={{ background: `url(${pp.img}) 0 0 / 260px` }}>
            <div className="gift relative rounded-[14px] bg-[#fff6e6] p-[clamp(14px,2vw,22px)] shadow-[inset_0_2px_14px_rgba(80,40,10,.35)]">
              <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${S.cols}, minmax(0,1fr))` }}>
                {Array.from({ length: S.slots }, (_, i) => {
                  const it = items[i]
                  return it ? (
                    <button
                      key={it.uid}
                      type="button"
                      aria-label={`Tirar ${byId[it.id].name} da caixa`}
                      onClick={(e) => remove(it.uid, e.currentTarget.firstElementChild!)}
                      className="slot grid aspect-square cursor-pointer place-items-center rounded-xl bg-[radial-gradient(#fff,#f3dfc0)] p-2 hover:bg-[radial-gradient(#fff,#ecc9c9)]"
                    >
                      <img src={byId[it.id].img} alt="" loading="lazy" decoding="async" className="product-img h-[86%] w-auto" />
                    </button>
                  ) : (
                    <button
                      key={`vazio-${i}`}
                      type="button"
                      aria-label="Escolher um panetone para este espaço"
                      aria-haspopup="dialog"
                      disabled={closed}
                      onClick={() => setPicking(true)}
                      className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-[#e2c9a8] bg-[#fbecd3] text-[26px] font-extrabold text-[#b28a5c] transition hover:border-ruby hover:bg-[#f7dcc0] hover:text-ruby disabled:cursor-default"
                    >
                      +
                    </button>
                  )
                })}
              </div>

              {picking && !closed && !full && (
                <div className="absolute inset-0 z-[6] grid place-items-center rounded-[14px] bg-[#2b0510]/55 p-3" onClick={() => setPicking(false)}>
                  <div
                    role="dialog"
                    aria-label="Escolher panetone"
                    onClick={(e) => e.stopPropagation()}
                    className="picker max-h-full w-full max-w-[460px] overflow-y-auto rounded-2xl bg-[#fffaf0] p-3 text-[#3a1a10] shadow-[0_20px_50px_rgba(0,0,0,.45)] sm:p-4"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="font-serif text-lg italic">Qual vai nesse espaço?</p>
                      <button type="button" aria-label="Fechar" onClick={() => setPicking(false)} className="grid size-9 cursor-pointer place-items-center rounded-full text-xl hover:bg-black/8">×</button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {products.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => { put(p.id); setPicking(false) }}
                          className="picker-item grid cursor-pointer justify-items-center gap-1 rounded-xl p-1.5 text-center text-[12px] leading-tight font-semibold hover:bg-[#f3e2c6]"
                        >
                          <img src={p.img} alt="" className="product-img h-14 w-auto" />
                          <span>{p.name}</span>
                          <b className="text-ruby">{brl(p.price)}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {closed && (
                <div
                  className="wrapper absolute -inset-3 z-[4] grid place-items-center overflow-hidden rounded-[22px]"
                  style={{ background: `url(${pp.img}) 0 0 / 260px` }}
                >
                  {/* luz e volume do papel: brilho na diagonal e bordas mais escuras */}
                  <i className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,.22),transparent_35%,transparent_65%,rgba(0,0,0,.25))] shadow-[inset_0_0_70px_rgba(0,0,0,.5)]" />
                  {/* fitas de cetim champanhe, no mesmo tom do laço */}
                  {/* fitas de cetim: textura chata no tom do laço (gerada por scripts/ribbon_tex.py) e sombra curta, encostada no papel */}
                  <i className="ribbon-h absolute inset-x-0 top-1/2 h-[clamp(30px,9%,46px)] -translate-y-1/2 shadow-[0_3px_5px_rgba(40,0,8,.45),0_-1px_2px_rgba(40,0,8,.25)]" style={{ background: `url(${ribbonH}) 0 0 / auto 100% repeat-x` }} />
                  <i className="ribbon-v absolute inset-y-0 left-1/2 w-[clamp(30px,9%,46px)] -translate-x-1/2 shadow-[3px_0_5px_rgba(40,0,8,.45),-1px_0_2px_rgba(40,0,8,.25)]" style={{ background: `url(${ribbonV}) 0 0 / 100% auto repeat-y` }} />
                  {/* o nó do laço fica a ~38% da altura da imagem: desce um pouco para cair no cruzamento das fitas */}
                  <img src={bow} alt="" decoding="async" className="bow relative w-[min(46%,240px)] translate-y-[14%] drop-shadow-[0_10px_10px_rgba(40,0,8,.55)]" />
                </div>
              )}

              {/* cartãozinho */}
              <div className="relative z-[5] mx-2 mt-4 -rotate-[1.5deg] rounded bg-[#fffdf7] p-3 font-serif text-sm leading-snug text-[#3a1a10] italic shadow-[0_12px_30px_-10px_rgba(0,0,0,.5)] sm:absolute sm:right-[-14px] sm:bottom-[-22px] sm:m-0 sm:w-[min(46%,190px)] sm:rotate-[5deg]">
                <b className="block font-script text-[22px] font-normal text-ruby not-italic">Para alguém especial</b>
                {msg || 'Escreva sua mensagem ao lado.'}
              </div>
            </div>
            </div>

            <div className="panel grid gap-2">
              <div className="relative h-2.5 rounded-full bg-cream/12">
                <i className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,var(--color-gold-2),var(--color-gold))] transition-[width] duration-500" style={{ width: `${(items.length / 9) * 100}%` }} />
              </div>
              <div className="relative h-[34px] text-[13px] text-mute">
                {TIERS.map((t, j) => (
                  <span
                    key={t.items}
                    className={`absolute leading-tight whitespace-nowrap ${j === TIERS.length - 1 ? '-translate-x-full text-right' : '-translate-x-1/2 text-center'} ${items.length >= t.items ? 'font-extrabold text-gold' : ''}`}
                    style={{ left: `${(t.items / 9) * 100}%` }}
                  >
                    {t.items} itens<br />{t.off * 100}% off
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div>{items.length} de {S.slots} espaços{off ? ` · ${off * 100}% de desconto` : ''}</div>
                  {off > 0 && <s className="text-sm text-mute">{brl(subtotal)}</s>}
                </div>
                <div className="font-display text-[clamp(34px,4vw,46px)] leading-none whitespace-nowrap text-gold">{brl(subtotal * (1 - off))}</div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" data-wrap className="btn-gold flex-[1_1_180px]" onClick={toggleClose}>{closed ? 'Abrir a caixa' : 'Fechar a caixa'}</button>
                <button type="button" className="btn-ghost flex-[1_1_180px]" onClick={addKit}>Adicionar ao carrinho</button>
              </div>
              <button
                type="button"
                aria-pressed={sound}
                onClick={() => { setMuted(sound); setSound(!sound) }}
                className="min-h-11 cursor-pointer justify-self-start text-[13px] text-mute underline-offset-4 hover:text-gold hover:underline"
              >
                {sound ? '♪ Som ligado' : '♪ Som desligado'}
              </button>
            </div>
          </div>

          {/* prateleira */}
          <div className="panel [grid-area:pick]">
            <h4 className="mb-2.5 text-sm font-extrabold text-gold">Toque para colocar na caixa</h4>
            <div className="no-scrollbar -mx-[18px] flex snap-x gap-2 overflow-x-auto px-[18px] pb-1 sm:mx-0 sm:grid sm:overflow-visible sm:px-0">
              {products.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-pick
                  disabled={full || closed}
                  onClick={() => put(p.id)}
                  className="grid min-h-[60px] w-[200px] flex-none snap-start cursor-pointer grid-cols-[48px_minmax(0,1fr)] sm:w-auto gap-x-2.5 rounded-[14px] bg-cream/6 py-1.5 pr-3 pl-1.5 text-left text-sm leading-tight font-semibold enabled:hover:bg-gold/16 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <img src={p.img} alt="" loading="lazy" decoding="async" className="row-span-2 h-12 w-auto justify-self-center" />
                  <span className="self-end">{p.name}</span>
                  <b className="self-start whitespace-nowrap text-gold">{brl(p.price)}</b>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
