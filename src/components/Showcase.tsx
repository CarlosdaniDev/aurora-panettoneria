import { useLayoutEffect, useRef, useState } from 'react'
import { products } from '../data/products'
import { brl, gsap, reducedMotion, useGSAP } from '../lib/motion'
import { useCart } from '../context/CartContext'
import Podium from './Podium'

const n = products.length
const wrap = (i: number) => (i + n) % n

/** Vitrine: o holofote troca de cor e a caixa cai no pedestal a cada produto */
export default function Showcase() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const thumbs = useRef<HTMLDivElement>(null)
  const dir = useRef(0)
  const busy = useRef(false)
  const [i, setI] = useState(0)
  const { addProduct } = useCart()
  const p = products[i]

  useGSAP(() => {
    if (reducedMotion) return
    gsap.from('.vgrid', { y: 40, opacity: 0, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: root.current, start: 'top 92%' } })
  }, { scope: root })

  // sai o produto atual -> troca o estado -> useLayoutEffect anima a entrada
  const go = (next: number, d: number) => {
    if (busy.current) return
    next = wrap(next)
    if (reducedMotion) return setI(next)
    busy.current = true
    gsap.to(stage.current, { '--spot': products[next].spot, duration: 0.8, ease: 'power2.out' })
    gsap.to([stage.current!.querySelector('.center .podium'), ...root.current!.querySelectorAll('.info > :not(.cart-row)')], {
      opacity: 0, x: -d * 50, duration: 0.28, ease: 'power2.in', stagger: 0.03,
      onComplete: () => { dir.current = d; setI(next) },
    })
  }

  useLayoutEffect(() => {
    const t = thumbs.current!.children[i] as HTMLElement
    thumbs.current!.scrollTo({ left: t.offsetLeft - thumbs.current!.clientWidth / 2 + t.clientWidth / 2, behavior: reducedMotion ? 'auto' : 'smooth' })
    const d = dir.current
    if (!d) return
    const q = gsap.utils.selector(root)
    gsap.fromTo(q('.center .podium'), { opacity: 0, x: 0 }, { opacity: 1, duration: 0.2 })
    gsap.fromTo(q('.center .lift'), { y: -160, opacity: 0, rotate: d * 10 }, { y: 0, opacity: 1, rotate: 0, duration: 0.9, ease: 'bounce.out', clearProps: 'transform' })
    gsap.fromTo(q('.center .ped'), { scaleX: 0.6, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' })
    gsap.fromTo(q('.side .podium'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 })
    gsap.fromTo(q('.info > :not(.cart-row)'), { opacity: 0, x: d * 40 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out', onComplete: () => { busy.current = false } })
  }, [i])

  return (
    <section id="vitrine" ref={root} className="band bg-night">
      <div className="mx-auto max-w-[1240px]">
        <div className="vgrid grid grid-cols-1 items-center gap-[clamp(20px,3vw,48px)] md:grid-cols-[minmax(0,.8fr)_minmax(0,1.4fr)]">
          <div className="info order-2 md:order-1" aria-live="polite">
            <div className="font-display text-[22px] text-gold">{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</div>
            <h3 className="display mt-2 mb-3.5 text-[clamp(40px,5vw,68px)]">{p.name}</h3>
            <p className="max-w-[420px] text-mute">{p.desc}</p>
            {/* preço + botão ficam parados na troca de produto (só o texto de cima anima) */}
            <div className="cart-row mt-5 flex flex-wrap items-center gap-4">
              <span className="price">{brl(p.price)}</span>
              <button type="button" className="btn-gold" onClick={() => addProduct(p, stage.current!.querySelector('.center img'))}>
                Adicionar ao carrinho
              </button>
            </div>
          </div>

          <div
            ref={stage}
            tabIndex={0}
            aria-label="Vitrine de produtos, use as setas do teclado para trocar"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1, 1) }
              if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1, -1) }
            }}
            className="relative order-1 h-[clamp(360px,40vw,520px)] overflow-hidden rounded-[28px] shadow-[inset_0_0_0_1px_rgba(255,226,196,.16)] outline-none md:order-2"
            style={{
              '--spot': products[0].spot,
              background: 'radial-gradient(55% 70% at 50% 18%, color-mix(in srgb, var(--spot) 85%, #fff 10%), transparent 70%), radial-gradient(80% 60% at 50% 100%, #1a0309, transparent), #24040d',
            } as React.CSSProperties}
          >
            {/* feixe de luz do holofote */}
            <div className="pointer-events-none absolute top-[-10%] left-1/2 h-[90%] w-[60%] -translate-x-1/2 bg-[linear-gradient(rgba(255,255,255,.16),transparent_80%)] [clip-path:polygon(38%_0,62%_0,100%_100%,0_100%)]" />
            <button type="button" aria-label="Produto anterior" onClick={() => go(i - 1, -1)} className="side absolute bottom-[12%] left-[5%] w-[min(20%,130px)] cursor-pointer opacity-75 max-sm:hidden">
              <Podium product={products[wrap(i - 1)]} />
            </button>
            <div className="center absolute bottom-[16%] left-1/2 w-[min(62%,300px)] -translate-x-1/2 sm:bottom-[8%] sm:w-[min(46%,300px)]">
              <Podium product={p} float />
            </div>
            <button type="button" aria-label="Próximo produto" onClick={() => go(i + 1, 1)} className="side absolute right-[5%] bottom-[12%] w-[min(20%,130px)] cursor-pointer opacity-75 max-sm:hidden">
              <Podium product={products[wrap(i + 1)]} />
            </button>
            <div className="absolute inset-x-0 bottom-2.5 z-[4] flex justify-center gap-2.5">
              <button type="button" className="round" aria-label="Anterior" onClick={() => go(i - 1, -1)}>←</button>
              <button type="button" className="round" aria-label="Próximo" onClick={() => go(i + 1, 1)}>→</button>
            </div>
          </div>
        </div>

        {/* miniaturas: scroller nativo com snap */}
        <div ref={thumbs} className="no-scrollbar fade-x flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-12 pt-[18px] pb-1.5">
          {products.map((q, j) => (
            <button
              key={q.id}
              type="button"
              aria-current={j === i}
              onClick={() => j !== i && go(j, j > i ? 1 : -1)}
              className={`flex min-h-14 flex-none cursor-pointer snap-center items-center gap-2.5 rounded-[14px] py-1.5 pr-3.5 pl-1.5 text-sm font-semibold ${
                j === i ? 'bg-gold/12 shadow-[inset_0_0_0_2px_var(--color-gold)]' : 'bg-cream/6 shadow-[inset_0_0_0_1px_rgba(255,226,196,.16)]'
              }`}
            >
              <img src={q.img} alt="" loading="lazy" decoding="async" className="h-11 w-auto" />
              {q.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
