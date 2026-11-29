import { useEffect, useState } from 'react'
import { useCart } from '../context/CartContext'
import { scrollToId } from '../lib/motion'

const links = [
  { id: 'colecao', label: 'Coleção' },
  { id: 'vitrine', label: 'Vitrine' },
  { id: 'kit', label: 'Monte seu kit', keep: true },
]

export default function Nav() {
  const { count, cartRef, setOpen } = useCart()
  const [solid, setSolid] = useState(false)

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const go = (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    scrollToId(id)
  }

  return (
    <nav
      className={`fixed inset-x-0 top-0 z-20 flex items-center gap-5 px-[max(5vw,16px)] py-3 transition-[background,box-shadow] duration-300 ${
        solid ? 'bg-night/95 shadow-[0_1px_0_rgba(255,226,196,.16)]' : ''
      }`}
    >
      <a href="#hero" onClick={(e) => go(e, 'hero')} className="mr-auto font-script text-[34px] leading-none no-underline">
        Aurora
      </a>
      <div className="flex gap-3 sm:gap-6">
        {links.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            onClick={(e) => go(e, l.id)}
            className={`text-[15px] font-semibold no-underline opacity-85 hover:text-gold hover:opacity-100 ${l.keep ? '' : 'max-sm:hidden'}`}
          >
            {l.label}
          </a>
        ))}
      </div>
      <button
        ref={cartRef}
        type="button"
        aria-label={`Abrir carrinho, ${count} ${count === 1 ? 'item' : 'itens'}`}
        className="round relative"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
        <i className="absolute -top-1 -right-1 h-[22px] min-w-[22px] rounded-full bg-ruby px-1.5 text-xs leading-[22px] font-extrabold text-white not-italic">
          {count}
        </i>
      </button>
    </nav>
  )
}
