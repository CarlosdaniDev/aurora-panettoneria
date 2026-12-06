import { lazy, Suspense, useEffect, useRef, useState } from 'react'

// o Three.js é pesado: vira um arquivo separado, baixado depois que a página já apareceu
// se o download falhar (rede instável), tenta mais uma vez antes de desistir
const loadBox3D = () => import('./Box3D').catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => import('./Box3D')))
const Box3D = lazy(loadBox3D)
// já começa a baixar o arquivo do 3D enquanto a intro roda (baixar não trava a tela; montar sim)
if (typeof window !== 'undefined') setTimeout(() => loadBox3D().catch(() => {}), 300)
import { products } from '../data/products'
import { gsap, mark3DReady, reducedMotion, scrollToId, ScrollTrigger, useGSAP } from '../lib/motion'
import Particles from './Particles'
import chocolate from '../assets/scenes/chocolate.webp'
import chocolateSm from '../assets/scenes/chocolate-960.webp'
import Podium from './Podium'
import ErrorBoundary from './ErrorBoundary'
import { ceiaStatus } from '../config'

const calc = () => {
  const { natal, alvo } = ceiaStatus()
  const s = Math.max(0, Math.floor((alvo.getTime() - Date.now()) / 1000))
  return { natal, v: [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60] }
}

function useCountdown() {
  const [v, setV] = useState(calc)
  useEffect(() => {
    const t = setInterval(() => setV(calc()), 1000)
    return () => clearInterval(t)
  }, [])
  return v
}

/** Hero: "o SABOR do NATAL" ao redor da caixa no pedestal. start = a intro liberou a tela. */
export default function Hero({ start, mount3D = true }: { start: boolean; mount3D?: boolean }) {
  const root = useRef<HTMLElement>(null)
  const { natal, v: [d, h, m, s] } = useCountdown()
  const progress = useRef(0) // 0 a 1: quanto a tampa da caixa 3D já abriu

  // entrada (só depois da intro)
  useGSAP(
    () => {
      if (!start || reducedMotion) return
      gsap
        .timeline()
        .from('.word-in', { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.12 })
        .from('.hsub > *', { y: 30, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out' }, '-=.6')
    },
    { scope: root, dependencies: [start] },
  )

  // scroll: palavras se afastam e a caixa desce (parallax) + mouse move a caixa
  useGSAP(
    () => {
      if (reducedMotion) return
      const onUpdate = (self: ScrollTrigger) => { progress.current = self.progress }
      const mm = gsap.matchMedia()
      // desktop: o hero trava na tela enquanto a tampa abre, depois segue a rolagem
      mm.add('(min-width: 900px)', () => {
        gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: '+=160%', pin: true, anticipatePin: 1, scrub: 1.2, onUpdate } })
          .to('.word-a', { xPercent: -22, opacity: 0.25, ease: 'none' })
          .to('.word-b', { xPercent: 22, opacity: 0.25, ease: 'none' }, '<')
          .to('.hsub', { opacity: 0, y: 30, ease: 'none' }, '<')
          .to('.hero-bg', { scale: 1.12, ease: 'none' }, '<')
      })
      // celular: também trava, com a caixa enquadrada no meio da tela, para dar tempo de ver o panetone sair
      mm.add('(max-width: 899px)', () => {
        const box = root.current!.querySelector('.hfig') as HTMLElement
        gsap.timeline({
          scrollTrigger: {
            trigger: box,
            // trava quando o centro da caixa chega um pouco acima do meio da tela
            start: 'center 52%',
            end: '+=130%',
            pin: root.current,
            anticipatePin: 1,
            scrub: 1,
            onUpdate,
          },
        })
          .to('.word-a', { opacity: 0.25, ease: 'none' })
          .to('.word-b', { opacity: 0.25, ease: 'none' }, '<')
          .to('.hero-bg', { scale: 1.1, ease: 'none' }, '<')
      })

    },
    { scope: root },
  )

  const word = 'display text-[clamp(56px,17vw,96px)] leading-[.92] md:text-[clamp(60px,9.5vw,156px)] overflow-hidden py-[.06em]'

  return (
    <header
      id="hero"
      ref={root}
      className="relative grid min-h-[min(100svh,960px)] content-center overflow-hidden px-[max(5vw,16px)] pt-[110px] pb-12 [background:radial-gradient(60%_55%_at_50%_45%,#7a1430_0%,transparent_70%),linear-gradient(#3d0714,#2b0510)]"
    >
      <img src={chocolate} srcSet={`${chocolateSm} 960w, ${chocolate} 1920w`} sizes="100vw" fetchPriority="high" decoding="async" alt="" aria-hidden="true" className="hero-bg pointer-events-none absolute inset-0 size-full object-cover opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(transparent_55%,#2b0510)]" />
      <Particles count={70} bokeh={0.35} crumbs={0.15} speed={0.6} paused={!start} />

      <div className="relative mx-auto grid w-full max-w-[1300px] grid-cols-1 items-center justify-items-center md:grid-cols-[minmax(0,1fr)_minmax(280px,470px)_minmax(0,1fr)] md:gap-[2vw] md:justify-items-stretch">
        <h1 className={`word-a ${word} text-center md:text-right`}>
          <span className="word-in block">
            <span className="accent mr-[.15em] inline text-[.4em] md:mr-0 md:mb-[.08em] md:block md:text-[.34em]">o</span>
            Sabor
          </span>
        </h1>
        <div className="hfig relative w-[min(88vw,400px)] md:w-auto">
          <ErrorBoundary fallback={<Podium product={products[0]} float />} onError={mark3DReady}>
          <Suspense fallback={<div className="aspect-[5/6] w-full" />}>
            {mount3D ? (
              <Box3D product={products[0]} start={start} progress={progress} fallback={<Podium product={products[0]} float />} />
            ) : (
              <div className="aspect-[5/6] w-full" />
            )}
          </Suspense>
          </ErrorBoundary>
        </div>
        <p className={`word-b ${word} text-center text-gold md:text-left`} aria-hidden="false">
          <span className="word-in block">
            <span className="accent mr-[.15em] inline text-[.4em] md:mr-0 md:mb-[.08em] md:block md:text-[.34em]">do</span>
            Natal
          </span>
        </p>
      </div>

      <div className="hsub relative mx-auto mt-7 flex w-full max-w-[1240px] flex-wrap items-center justify-center gap-6 text-center md:justify-between md:text-left">
        <p className="max-w-[440px] text-mute">
          Panetones de fermentação natural, assados em pequenas fornadas em Minas Gerais. Escolha o seu ou monte uma caixa para a família.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href="#kit" className="btn-gold" onClick={(e) => { e.preventDefault(); scrollToId('kit') }}>Montar meu kit</a>
          <a href="#colecao" className="btn-ghost" onClick={(e) => { e.preventDefault(); scrollToId('colecao') }}>Ver coleção</a>
        </div>
        {natal ? (
          <div className="rounded-xl bg-cream/7 px-4 py-3 font-display text-[26px] leading-none text-gold shadow-[inset_0_0_0_1px_rgba(255,226,196,.16)]">Feliz Natal! 🎄</div>
        ) : (
        <div className="flex items-end gap-2" aria-label="Contagem para a ceia de Natal">
          <span className="max-w-[90px] pr-1 text-left text-[13px] leading-tight text-mute">Faltam para a ceia</span>
          {[[d, 'dias'], [h, 'horas'], [m, 'min'], [s, 'seg']].map(([n, l]) => (
            <div key={l} className="min-w-[54px] rounded-xl bg-cream/7 px-1.5 py-2 text-center shadow-[inset_0_0_0_1px_rgba(255,226,196,.16)]">
              <b className="block font-display text-[28px] leading-none font-normal tabular-nums">{String(n).padStart(2, '0')}</b>
              <small className="text-[13px] text-mute">{l}</small>
            </div>
          ))}
        </div>
        )}
      </div>
    </header>
  )
}
