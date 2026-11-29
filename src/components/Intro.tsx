import { useRef } from 'react'
import chocolate from '../assets/scenes/chocolate.webp'
import chocolateSm from '../assets/scenes/chocolate-960.webp'
import { gsap, useGSAP } from '../lib/motion'
import Particles from './Particles'

/** Abertura: chocolate escorrendo, logo e a cortina subindo.
 *  onReveal dispara enquanto a cortina sobe (pra animar o hero junto); onDone no fim. */
export default function Intro({ onReveal, onDone, onHold }: { onReveal: () => void; onDone: () => void; onHold?: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)

  useGSAP(
    () => {
      document.documentElement.style.overflow = 'hidden'
      tl.current = gsap
        .timeline({
          paused: true, // só começa quando a foto e as fontes estiverem prontas (senão engasga)
          onComplete: () => {
            document.documentElement.style.overflow = ''
            onDone()
          },
        })
        .fromTo('.choc-mask', { yPercent: -100 }, { yPercent: 0, duration: 2, ease: 'power2.out' })
        .fromTo('.choc', { yPercent: 100, scale: 1.15 }, { yPercent: 0, scale: 1, duration: 2, ease: 'power2.out' }, 0)
        .from('.intro-logo', { y: 40, opacity: 0, scale: 0.85, duration: 1.1, ease: 'power3.out' }, 0.3)
        .from('.intro-tag', { y: 16, opacity: 0, duration: 0.7 }, 0.9)
        .to(root.current, { yPercent: -100, duration: 1.1, ease: 'power4.inOut' }, 2.6)
        .call(() => onHold?.(), [], 1.9) // logo parado na tela: bom momento pra montar o 3D sem ninguém ver o engasgo
        .call(onReveal, [], 2.95)

      // espera a foto do chocolate decodificar e as fontes carregarem (no máximo 1,5 s)
      const img = root.current!.querySelector<HTMLImageElement>('.choc')!
      const ready = Promise.all([img.decode().catch(() => {}), document.fonts.ready])
      const timeout = new Promise((r) => setTimeout(r, 1500))
      Promise.race([ready, timeout]).then(() => requestAnimationFrame(() => tl.current?.play()))
    },
    { scope: root },
  )

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="fixed inset-0 z-50 grid place-items-center overflow-hidden bg-[radial-gradient(120%_80%_at_50%_40%,#6b1028,#2b0510_70%)]"
    >
      <div className="choc-mask absolute inset-0 overflow-hidden will-change-transform">
        <img src={chocolate} srcSet={`${chocolateSm} 960w, ${chocolate} 1920w`} sizes="100vw" fetchPriority="high" alt="" className="choc absolute inset-0 size-full object-cover will-change-transform" />
      </div>
      <Particles count={90} bokeh={0.1} crumbs={0.5} speed={1} />
      <div className="relative text-center">
        <b className="intro-logo block font-script text-[clamp(72px,16vw,180px)] leading-none font-normal [text-shadow:0_6px_40px_rgba(0,0,0,.5)]">
          Aurora
        </b>
        <span className="intro-tag mt-2 block text-[15px] font-semibold text-gold">Panettoneria artesanal · Natal 2026</span>
      </div>
      <button type="button" className="btn-ghost absolute right-4 bottom-4" onClick={() => tl.current?.seek(2.55)}>
        Pular intro
      </button>
    </div>
  )
}
