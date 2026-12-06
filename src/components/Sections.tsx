import { useRef } from 'react'
import { products, type Product } from '../data/products'
import { brl, gsap, reducedMotion, scrollToId, ScrollTrigger, useGSAP } from '../lib/motion'
import { useCart } from '../context/CartContext'
import Podium from './Podium'
import ceia from '../assets/scenes/ceia.webp'
import ceiaSm from '../assets/scenes/ceia-960.webp'

/** quebra um texto em letras (cada palavra fica inteira numa linha) */
function Letters({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((word, w) => (
        <span key={w} className="inline-block whitespace-nowrap">
          {[...word].map((ch, i) => (
            <span key={i} className="char inline-block will-change-transform">{ch}</span>
          ))}
          {/* espaço entre palavras */}
          <span className="inline-block">&nbsp;</span>
        </span>
      ))}
    </>
  )
}

/** Título de seção: as letras sobem uma a uma, girando de leve, quando ele entra na tela */
export function SectionHead({ title, accent, text }: { title: string; accent: string; text: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    if (reducedMotion) return
    const st = { trigger: ref.current, start: 'top 95%' } // dispara assim que aparece na tela
    gsap.from(ref.current!.querySelectorAll('.char'), { yPercent: 110, rotateX: -80, opacity: 0, transformOrigin: '50% 100%', stagger: 0.015, duration: 0.55, ease: 'back.out(1.7)', scrollTrigger: st })
    gsap.from(ref.current!.querySelector('p'), { y: 20, opacity: 0, duration: 0.6, delay: 0.15, ease: 'power3.out', scrollTrigger: st })
  })
  return (
    <div ref={ref} className="mb-[clamp(32px,5vw,64px)] grid gap-3 text-center">
      {/* leitores de tela leem o título inteiro; as letras soltas ficam escondidas deles */}
      <h2 className="display text-[clamp(40px,6vw,76px)] [perspective:600px]" aria-label={`${title} ${accent}`}>
        <span aria-hidden="true">
          <Letters text={title} />
          <span className="accent">
            <Letters text={accent} />
          </span>
        </span>
      </h2>
      <p className="mx-auto max-w-[560px] text-mute">{text}</p>
    </div>
  )
}

/** Faixa dourada que corre de lado conforme a rolagem */
export function Marquee() {
  const ref = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    if (reducedMotion) return
    gsap.fromTo('.marq-track', { x: 0 }, { x: '-30%', ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } })
  }, { scope: ref })
  const item = ['Fermentação natural', '36 horas de massa mãe', 'Feito à mão em Minas', 'Natal 2026']
  return (
    <div ref={ref} aria-hidden="true" className="overflow-hidden bg-gold py-3.5 whitespace-nowrap text-ink">
      <div className="marq-track inline-block font-display text-[clamp(22px,3vw,34px)] leading-none uppercase">
        {Array.from({ length: 6 }).flatMap((_, k) =>
          item.map((t, i) => (
            <span key={`${k}-${i}`}>
              {t}
              <em className="mx-[.5em] font-script text-ruby not-italic normal-case">·</em>
            </span>
          )),
        )}
      </div>
    </div>
  )
}

function AddButton({ product, big = false }: { product: Product; big?: boolean }) {
  const { addProduct } = useCart()
  return (
    <button
      type="button"
      aria-label={`Adicionar ${product.name}`}
      className={big ? 'btn-gold' : 'grid size-11 flex-none cursor-pointer place-items-center rounded-full bg-ruby text-2xl font-extrabold text-white transition hover:scale-110 hover:bg-[#e01538]'}
      onClick={(e) => addProduct(product, e.currentTarget.closest('article')?.querySelector('img'))}
    >
      {big ? 'Adicionar' : '+'}
    </button>
  )
}

/** card do Panettone/Chocottone (fora do componente: o React não recria a cada render) */
function DuoCard({ p, cls }: { p: Product; cls: string }) {
  return (
  <article className={`arch ${cls} w-[80%] flex-none snap-center px-5 pt-8 pb-6 text-center sm:w-[60%] md:w-auto md:px-[clamp(18px,3vw,36px)] md:pt-[clamp(28px,4vw,48px)] md:pb-7`} style={{ '--c': p.spot } as React.CSSProperties}>
    <Podium product={p} float className="mx-auto max-w-[300px]" />
    <h3 className="display mt-4 text-[30px] md:mt-[18px] md:text-[clamp(28px,3.4vw,42px)]">{p.name}</h3>
    <p className="mx-auto mt-2 mb-4 max-w-[340px] text-[15px] leading-snug text-mute md:mt-2.5 md:text-base">{p.desc}</p>
    <div className="flex flex-wrap items-center justify-center gap-3.5">
      <span className="price">{brl(p.price)}</span>
      <AddButton product={p} big />
    </div>
  </article>
)
}

/** Panettone & Chocottone: os dois cards entram pelas laterais com scrub */
export function Duo() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(() => {
    if (reducedMotion) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px)', () => {
      gsap.timeline({ scrollTrigger: { trigger: '.duo', start: 'top 100%', end: 'top 15%', scrub: 1.2 } })
        .from('.duo-a', { xPercent: -60, rotate: -8, opacity: 0 })
        .from('.duo-b', { xPercent: 60, rotate: 8, opacity: 0 }, '<')
        .from('.amp', { scale: 0, rotate: -180 }, '<.1')
    })
    mm.add('(max-width: 899px)', () => {
      gsap.from(['.duo-a', '.duo-b'], { y: 40, opacity: 0, stagger: 0.08, duration: 0.55, scrollTrigger: { trigger: '.duo', start: 'top 95%' } })
    })
  }, { scope: ref })


  return (
    <section id="duo" ref={ref} className="band bg-[linear-gradient(#2b0510,#3d0714)]">
      <div className="mx-auto max-w-[1240px]">
        <SectionHead title="Panettone" accent="& Chocottone" text="A dupla que não pode faltar na ceia: a receita clássica com frutas e a versão com gotas de chocolate." />
        {/* celular: carrossel de arrastar pro lado (o próximo card aparece na borda); PC: lado a lado com o "&" */}
        <div className="duo no-scrollbar -mx-[max(5vw,16px)] flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto px-[10%] pb-2 md:mx-0 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center md:gap-[clamp(12px,3vw,40px)] md:overflow-visible md:px-0">
          <DuoCard p={products[0]} cls="duo-a" />
          <div className="amp hidden text-center font-serif leading-none font-bold text-gold italic md:block md:text-[clamp(90px,12vw,170px)]" aria-hidden="true">&amp;</div>
          <DuoCard p={products[1]} cls="duo-b" />
        </div>
        <p className="rec-hide mt-3 text-center text-[13px] text-mute md:hidden" aria-hidden="true">Arraste para o lado →</p>
      </div>
    </section>
  )
}

/** Grade com toda a coleção; os cards entram em lote (ScrollTrigger.batch) */
export function Collection() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(() => {
    if (reducedMotion) return
    // os cards começam a entrar ANTES de chegar na tela (100px abaixo dela), rápido e com pouco deslocamento:
    // assim, mesmo rolando depressa, nunca aparece card vazio
    gsap.set('.card', { opacity: 0, y: 40 })
    ScrollTrigger.batch('.card', { start: 'top bottom+=100', onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, stagger: 0.06, duration: 0.5, ease: 'power2.out', overwrite: true }) })
  }, { scope: ref })

  return (
    <section id="colecao" ref={ref} className="band bg-wine">
      <div className="mx-auto max-w-[1240px]">
        <SectionHead title="A coleção" accent="de Natal" text="Sete receitas, todas com massa mãe e 36 horas de fermentação." />
        {/* flex + justify-center: a última linha fica centralizada (7 produtos = 4 + 3 no PC) */}
        <div className="flex flex-wrap justify-center gap-3 sm:gap-5 [&>*]:w-[calc((100%-0.75rem)/2)] sm:[&>*]:w-[calc((100%-2.5rem)/3)] lg:[&>*]:w-[calc((100%-3.75rem)/4)]">
          {products.map((p) => (
            <article
              key={p.id}
              className="card arch group flex flex-col px-3 pt-6 pb-3.5 sm:px-[18px] sm:pt-7 sm:pb-[18px] transition duration-300 hover:-translate-y-1.5 hover:shadow-[inset_0_0_0_1px_rgba(242,193,78,.55)]"
              style={{ '--c': p.spot } as React.CSSProperties}
            >
              {/* no celular a área é menor; object-contain mantém a proporção da caixa (antes ela era espremida na largura) */}
              <div className="flex h-[150px] items-end justify-center sm:h-[200px]">
                <img
                  src={p.img}
                  alt={p.name}
                  loading="lazy"
                  className="product-img w-auto max-w-[85%] object-contain object-bottom transition duration-500 ease-[cubic-bezier(.3,1.6,.5,1)] group-hover:-translate-y-2 group-hover:scale-105 group-hover:-rotate-3"
                  style={{ height: `${(p.scale ?? 1) * 100}%` }}
                />
              </div>
              <h3 className="mt-3 text-[17px] leading-tight font-extrabold">{p.name}</h3>
              <small className="text-[13px] text-mute">{p.weight}</small>
              <div className="mt-auto flex items-center justify-between gap-2 pt-3.5">
                <span className="price">{brl(p.price)}</span>
                <AddButton product={p} />
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 text-center text-[13px] text-mute">Marca, produtos e preços fictícios, criados para este projeto.</p>
      </div>
    </section>
  )
}

/** Chamada final + rodapé */
export function Final() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(() => {
    if (reducedMotion) return
    gsap.from('h2', { y: 50, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: ref.current, start: 'top 90%' } })
    gsap.fromTo('.ceia', { yPercent: -12, scale: 1.15 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } })
  }, { scope: ref })
  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); scrollToId(id) }
  return (
    <>
      <section
        id="final"
        ref={ref}
        className="band relative overflow-hidden bg-wine py-[clamp(96px,14vw,200px)] text-center"
      >
        <img src={ceia} srcSet={`${ceiaSm} 960w, ${ceia} 1920w`} sizes="100vw" decoding="async" alt="Mesa de ceia com panetone fatiado e chocolate quente" className="ceia absolute inset-0 size-full object-cover" loading="lazy" />
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_50%,rgba(43,5,16,.55),rgba(43,5,16,.92))]" />
        <h2 className="relative font-serif text-[clamp(44px,7vw,96px)] leading-[1.02] font-medium tracking-tight [text-shadow:0_4px_30px_rgba(0,0,0,.6)]">
          Que a sua ceia tenha
          <br />
          <em className="text-gold">cheiro de Aurora.</em>
        </h2>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <a href="#kit" className="btn-gold" onClick={go('kit')}>Montar meu kit</a>
          <a href="#colecao" className="btn-ghost" onClick={go('colecao')}>Ver a coleção</a>
        </div>
      </section>
      <footer className="bg-[#1c030a] px-[max(5vw,16px)] pt-12 pb-7">
        <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-7 lg:grid-cols-[1.3fr_repeat(3,minmax(0,1fr))]">
          <div className="col-span-2 lg:col-span-1">
            <div className="font-script text-[44px] leading-none">Aurora</div>
            <p className="mt-2.5 max-w-[260px] text-mute">Panettoneria artesanal. Fornadas pequenas, entregas em todo o Brasil de 1º a 22 de dezembro.</p>
          </div>
          {[
            ['Coleção', [['Panettone clássico', 'colecao'], ['Chocottone', 'colecao'], ['Linha zero açúcar', 'colecao'], ['Kits de presente', 'kit']]],
            ['A marca', [['Nossa receita', 'duo'], ['Vitrine', 'vitrine'], ['Natal 2026', 'final']]],
          ].map(([t, items]) => (
            <div key={t as string}>
              <h5 className="mb-2.5 text-sm font-extrabold text-gold">{t as string}</h5>
              <ul className="grid gap-1.5 text-[15px] text-mute">
                {(items as string[][]).map(([l, id]) => (
                  <li key={l}><a href={`#${id}`} onClick={go(id)} className="no-underline hover:text-gold">{l}</a></li>
                ))}
              </ul>
            </div>
          ))}
          <div className="col-span-2 lg:col-span-1">
            <h5 className="mb-2.5 text-sm font-extrabold text-gold">Atendimento</h5>
            <ul className="grid gap-1.5 text-[15px] break-words text-mute">
              <li>WhatsApp (31) 99531-2787</li>
              <li>contato@aurorapanettoneria.com.br</li>
              <li>Seg. a sáb., 8h às 18h</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-9 flex max-w-[1240px] flex-wrap justify-between gap-2.5 border-t border-cream/15 pt-[18px] text-[13px] text-mute">
          <span>© 2026 Aurora Panettoneria</span>
          <span>Marca fictícia: projeto de portfólio. Contatos e preços de exemplo.</span>
        </div>
      </footer>
    </>
  )
}
