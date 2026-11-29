import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { byId, type Product } from '../data/products'
import { gsap, reducedMotion } from '../lib/motion'

/** item avulso da coleção */
export type ProductLine = { key: string; kind: 'product'; id: string; qty: number }
/** kit montado no "Monte seu kit": guarda o conteúdo, o papel e o cartão */
export type KitLine = {
  key: string
  kind: 'kit'
  qty: number
  size: string // "Caixa M"
  items: string[] // ids dos produtos dentro
  paper: string // "Vermelho"
  message: string
  discount: number // 0.05 = 5%
}
export type Line = ProductLine | KitLine
export type NewKit = Omit<KitLine, 'key' | 'kind' | 'qty'>

/** preço de 1 unidade da linha (o kit já vem com o desconto aplicado) */
export const unitPrice = (l: Line) =>
  l.kind === 'product' ? byId[l.id].price : l.items.reduce((s, id) => s + byId[id].price, 0) * (1 - l.discount)
/** imagem que representa a linha */
export const lineImage = (l: Line) => byId[l.kind === 'product' ? l.id : l.items[0]].img

type Cart = {
  lines: Line[]
  count: number
  total: number
  open: boolean
  setOpen: (v: boolean) => void
  addProduct: (p: Product, from?: Element | null) => void
  addKit: (kit: NewKit, from?: Element | null) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  clear: () => void
  toast: (msg: string) => void
  cartRef: React.RefObject<HTMLButtonElement | null>
}

const CartContext = createContext<Cart | null>(null)
const STORAGE = 'aurora-carrinho'

function load(): Line[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE) ?? '[]')
    // descarta itens de produtos que não existem mais
    return Array.isArray(raw) ? raw.filter((l: Line) => (l.kind === 'product' ? byId[l.id] : l.items?.every((id) => byId[id]))) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>(load)
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const [show, setShow] = useState(false)
  const timer = useRef<number>(0)
  const cartRef = useRef<HTMLButtonElement>(null)

  // carrinho fica salvo neste navegador (some se a pessoa limpar os dados do site)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(lines))
    } catch {
      /* modo privado ou armazenamento bloqueado: segue sem salvar */
    }
  }, [lines])

  const toast = useCallback((m: string) => {
    setMsg(m)
    setShow(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setShow(false), 2600)
  }, [])

  /** a imagem "voa" do produto até o ícone do carrinho, depois o número pula */
  const fly = useCallback((img: string, from: Element | null | undefined, done: () => void) => {
    const cart = cartRef.current
    if (reducedMotion || !from || !cart) return done()
    const a = from.getBoundingClientRect()
    const b = cart.getBoundingClientRect()
    const el = document.createElement('img')
    el.src = img
    el.alt = ''
    el.className = 'pointer-events-none fixed z-[70] w-[70px] product-img'
    document.body.appendChild(el)
    gsap.set(el, { left: a.left + a.width / 2 - 35, top: a.top + a.height / 2 - 45 })
    gsap.to(el, { left: b.left + b.width / 2 - 35, duration: 0.8, ease: 'power1.inOut' })
    gsap.to(el, {
      top: b.top - 24, scale: 0.3, rotate: -25, duration: 0.8, ease: 'back.in(1.4)',
      onComplete: () => { el.remove(); done() },
    })
  }, [])

  const bump = useCallback(() => {
    if (!reducedMotion) gsap.fromTo(cartRef.current, { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' })
  }, [])

  const addProduct = useCallback<Cart['addProduct']>((p, from) => {
    toast(`${p.name} foi para o carrinho`)
    fly(p.img, from, () => {
      setLines((ls) => {
        const found = ls.find((l) => l.kind === 'product' && l.id === p.id)
        return found ? ls.map((l) => (l === found ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { key: `p-${p.id}`, kind: 'product', id: p.id, qty: 1 }]
      })
      bump()
    })
  }, [toast, fly, bump])

  const addKit = useCallback<Cart['addKit']>((kit, from) => {
    toast(`Kit com ${kit.items.length} ${kit.items.length > 1 ? 'itens' : 'item'} foi para o carrinho`)
    fly(byId[kit.items[0]].img, from, () => {
      // cada kit é único (conteúdo e cartão podem mudar), então vira uma linha nova
      setLines((ls) => [...ls, { ...kit, key: `k-${Date.now()}`, kind: 'kit', qty: 1, items: [...kit.items] }])
      bump()
    })
  }, [toast, fly, bump])

  const setQty = useCallback((key: string, qty: number) => {
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty: Math.min(qty, 20) } : l))))
  }, [])
  const remove = useCallback((key: string) => setLines((ls) => ls.filter((l) => l.key !== key)), [])
  const clear = useCallback(() => setLines([]), [])

  const value = useMemo<Cart>(() => ({
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    total: lines.reduce((s, l) => s + unitPrice(l) * l.qty, 0),
    open, setOpen, addProduct, addKit, setQty, remove, clear, toast, cartRef,
  }), [lines, open, addProduct, addKit, setQty, remove, clear, toast])

  return (
    <CartContext.Provider value={value}>
      {children}
      <div
        role="status"
        className={`fixed bottom-5 left-1/2 z-[80] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-xl bg-cream px-[18px] py-3 text-[15px] font-bold text-ink shadow-2xl transition-transform duration-300 ${show ? 'translate-y-0' : 'translate-y-[160%]'}`}
      >
        {msg}
      </div>
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart precisa estar dentro de <CartProvider>')
  return ctx
}
