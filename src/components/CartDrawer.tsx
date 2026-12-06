import { useEffect, useRef, useState } from 'react'
import { byId } from '../data/products'
import { lineImage, MAX_QTY, unitPrice, useCart, type Line } from '../context/CartContext'
import { brl, getLenis, gsap, reducedMotion } from '../lib/motion'

// WhatsApp que recebe os pedidos: DDI 55 + DDD 31 + número
const WHATSAPP = '5531995312787'
const FRETE_GRATIS = 150 // acima disso o frete é grátis

const lineName = (l: Line) => (l.kind === 'product' ? byId[l.id].name : `Kit de Natal (${l.size})`)

/** conta quantos de cada produto tem no kit: "2× Chocottone, 1× Panettone Clássico" */
const kitContents = (ids: string[]) => {
  const n: Record<string, number> = {}
  ids.forEach((id) => (n[id] = (n[id] ?? 0) + 1))
  return Object.entries(n).map(([id, q]) => `${q}× ${byId[id].name}`).join(', ')
}

/** monta o texto do pedido que vai pronto para o WhatsApp */
function orderText(lines: Line[], total: number, name: string) {
  const rows = lines.map((l) => {
    const head = `• ${l.qty}× ${lineName(l)} - ${brl(unitPrice(l) * l.qty)}`
    if (l.kind === 'product') return head
    return `${head}\n   ${kitContents(l.items)}\n   Papel ${l.paper.toLowerCase()}${l.discount ? `, ${l.discount * 100}% off` : ''}${l.message ? `\n   Cartão: "${l.message}"` : ''}`
  })
  return [`Olá, Aurora! ${name ? `Sou ${name} e ` : ''}quero fazer este pedido de Natal:`, '', ...rows, '', `Total: ${brl(total)}`].join('\n')
}

export default function CartDrawer() {
  const { lines, total, count, open, setOpen, setQty, remove, clear, cartRef } = useCart()
  const panel = useRef<HTMLDivElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const [mounted, setMounted] = useState(open)
  const [name, setName] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)

  // abre/fecha com animação; enquanto aberto, a página atrás não rola
  // (monta no próprio render: abrir não precisa de um efeito só pra isso)
  if (open && !mounted) setMounted(true)
  useEffect(() => {
    if (!mounted) return
    const lenis = getLenis()
    // cancela a animação anterior: abrir enquanto ainda está fechando não pode
    // deixar o "fechou" terminar depois e desmontar a gaveta aberta
    gsap.killTweensOf([panel.current, shade.current])
    if (open) {
      lenis?.stop()
      document.documentElement.style.overflow = 'hidden'
      closeBtn.current?.focus()
      if (!reducedMotion) {
        gsap.fromTo(panel.current, { xPercent: 100 }, { xPercent: 0, duration: 0.55, ease: 'power3.out' })
        gsap.fromTo(shade.current, { opacity: 0 }, { opacity: 1, duration: 0.4 })
        gsap.from(panel.current!.querySelectorAll('.cart-line'), { x: 40, opacity: 0, stagger: 0.05, duration: 0.45, delay: 0.15, ease: 'power3.out' })
      }
    } else {
      const done = () => {
        setMounted(false)
        setConfirmClear(false)
        document.documentElement.style.overflow = ''
        lenis?.start()
        cartRef.current?.focus({ preventScroll: true }) // o foco volta para o botão do carrinho
      }
      if (reducedMotion) done()
      else {
        gsap.to(shade.current, { opacity: 0, duration: 0.3 })
        gsap.to(panel.current, { xPercent: 100, duration: 0.4, ease: 'power3.in', onComplete: done })
      }
    }
  }, [open, mounted, cartRef])

  // Esc fecha
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open, setOpen])

  if (!mounted) return null

  const missing = Math.max(0, FRETE_GRATIS - total)
  const waLink = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(orderText(lines, total, name.trim()))}`

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Carrinho">
      <div ref={shade} className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
      <div
        ref={panel}
        data-lenis-prevent
        className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-[linear-gradient(#3d0714,#2b0510)] shadow-[-20px_0_60px_rgba(0,0,0,.5)]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-cream/12 px-5 py-4">
          <h2 className="display text-[30px]">
            Carrinho <span className="accent text-[22px]">{count ? `${count} ${count > 1 ? 'itens' : 'item'}` : ''}</span>
          </h2>
          <button ref={closeBtn} type="button" className="round" aria-label="Fechar carrinho" onClick={() => setOpen(false)}>×</button>
        </header>

        {lines.length === 0 ? (
          <div className="grid flex-1 place-items-center content-center gap-4 px-8 text-center">
            <p className="font-serif text-2xl text-gold italic">Seu carrinho está vazio</p>
            <p className="text-mute">Escolha um panetone da coleção ou monte uma caixa de presente.</p>
            <button type="button" className="btn-gold" onClick={() => { setOpen(false); setTimeout(() => getLenis()?.scrollTo('#colecao', { offset: -64 }), 450) }}>
              Ver a coleção
            </button>
          </div>
        ) : (
          <>
            {/* barra de frete grátis */}
            <div className="border-b border-cream/12 px-5 py-3 text-sm">
              {missing > 0 ? (
                <p>Faltam <b className="text-gold">{brl(missing)}</b> para o <b>frete grátis</b></p>
              ) : (
                <p className="font-bold text-gold">Você ganhou frete grátis!</p>
              )}
              <div className="mt-2 h-1.5 rounded-full bg-cream/12">
                <i className="block h-full rounded-full bg-[linear-gradient(90deg,var(--color-gold-2),var(--color-gold))] transition-[width] duration-500" style={{ width: `${Math.min(100, (total / FRETE_GRATIS) * 100)}%` }} />
              </div>
            </div>

            <ul className="flex-1 overflow-y-auto px-5 py-3">
              {lines.map((l) => (
                <li key={l.key} className="cart-line flex gap-3 border-b border-cream/8 py-3.5">
                  <div className="relative grid size-[72px] flex-none place-items-center rounded-xl bg-cream/6">
                    <img src={lineImage(l)} alt="" className="product-img h-[60px] w-auto" />
                    {l.kind === 'kit' && (
                      <span className="absolute -right-1.5 -bottom-1.5 rounded-full bg-ruby px-1.5 text-[11px] leading-5 font-extrabold">{l.items.length}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="leading-tight font-bold">{lineName(l)}</p>
                      <button type="button" aria-label={`Remover ${lineName(l)}`} onClick={() => remove(l.key)} className="-mt-1 -mr-2 grid size-9 flex-none cursor-pointer place-items-center rounded-full text-mute hover:bg-cream/10 hover:text-cream">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                      </button>
                    </div>
                    {l.kind === 'product' ? (
                      <p className="text-[13px] text-mute">{byId[l.id].weight} · {brl(unitPrice(l))} cada</p>
                    ) : (
                      <div className="text-[13px] leading-snug text-mute">
                        <p>{kitContents(l.items)}</p>
                        <p>Papel {l.paper.toLowerCase()}{l.discount ? <span className="text-gold"> · {l.discount * 100}% off</span> : null}</p>
                        {l.message && <p className="mt-0.5 truncate font-serif italic">“{l.message}”</p>}
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full bg-cream/8">
                        <button type="button" aria-label="Diminuir quantidade" onClick={() => setQty(l.key, l.qty - 1)} className="grid size-9 cursor-pointer place-items-center rounded-full text-lg font-bold hover:bg-cream/12">−</button>
                        <span className="w-7 text-center font-bold tabular-nums" aria-live="polite">{l.qty}</span>
                        <button type="button" aria-label="Aumentar quantidade" disabled={l.qty >= MAX_QTY} onClick={() => setQty(l.key, l.qty + 1)} className="grid size-9 cursor-pointer place-items-center rounded-full text-lg font-bold hover:bg-cream/12 disabled:cursor-not-allowed disabled:opacity-35">+</button>
                      </div>
                      <span className="price text-lg">{brl(unitPrice(l) * l.qty)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="grid gap-3 border-t border-cream/12 px-5 py-4">
              <div className="flex items-end justify-between">
                <span className="text-mute">Total</span>
                <span className="font-display text-[34px] leading-none text-gold">{brl(total)}</span>
              </div>
              <label className="grid gap-1 text-[13px] text-mute">
                Seu nome (opcional, vai na mensagem)
                <input id="cart-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="min-h-11 rounded-xl border border-cream/15 bg-cream/6 px-3 text-base text-cream" />
              </label>
              <a href={waLink} target="_blank" rel="noreferrer" className="btn-gold">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2l-.5-.3Z" /></svg>
                Finalizar pelo WhatsApp
              </a>
              <p className="text-center text-[12px] text-mute">
                Abre o WhatsApp com o pedido pronto para (31) 99531-2787.
              </p>
              {confirmClear ? (
                <div className="flex items-center justify-center gap-3 text-sm">
                  <span>Esvaziar o carrinho?</span>
                  <button type="button" className="cursor-pointer font-bold text-[#ff8a9a] underline" onClick={() => { clear(); setConfirmClear(false) }}>Sim, esvaziar</button>
                  <button type="button" className="cursor-pointer text-mute underline" onClick={() => setConfirmClear(false)}>Cancelar</button>
                </div>
              ) : (
                <button type="button" className="min-h-9 cursor-pointer text-sm text-mute underline-offset-4 hover:text-cream hover:underline" onClick={() => setConfirmClear(true)}>
                  Esvaziar carrinho
                </button>
              )}
            </footer>
          </>
        )}
      </div>
    </div>
  )
}
