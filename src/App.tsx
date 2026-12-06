import { useEffect, useState } from 'react'
import { CartProvider } from './context/CartContext'
import { gsap, reducedMotion, ScrollTrigger, startLenis } from './lib/motion'
import Intro from './components/Intro'
import CartDrawer from './components/CartDrawer'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Showcase from './components/Showcase'
import KitBuilder from './components/KitBuilder'
import { Collection, Duo, Final, Marquee } from './components/Sections'
import { recMode, runTour } from './lib/recTour'

export default function App() {
  const [introOn, setIntroOn] = useState(!reducedMotion)
  const [revealed, setRevealed] = useState(reducedMotion)

  // rolagem suave, parada enquanto a intro está na tela
  useEffect(() => {
    const lenis = startLenis()
    if (introOn) lenis?.stop()
    else {
      lenis?.start()
      // recalcula as posições quando o navegador estiver ocioso (não no meio da animação de entrada)
      const ric = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 300))
      ric(() => ScrollTrigger.refresh(), { timeout: 1500 })
      if (recMode) runTour()
    }
  }, [introOn])

  // botões "magnéticos": puxam um pouco na direção do cursor e voltam com efeito de mola
  useEffect(() => {
    if (reducedMotion || !matchMedia('(pointer: fine)').matches) return
    let current: HTMLElement | null = null
    const release = (el: HTMLElement) => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,.4)' })
    const move = (e: PointerEvent) => {
      const el = (e.target instanceof Element ? e.target.closest<HTMLElement>('.btn-gold, .btn-ghost, .round') : null)
      if (current && current !== el) release(current)
      current = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - (r.left + r.width / 2)) * 0.3
      const y = (e.clientY - (r.top + r.height / 2)) * 0.4
      gsap.to(el, { x, y, duration: 0.35, ease: 'power3.out' })
    }
    // cursor saiu da janela (ou trocou de aba): o botão não pode ficar "puxado" fora do lugar
    const leave = () => {
      if (current) release(current)
      current = null
    }
    document.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    addEventListener('blur', leave)
    return () => {
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      removeEventListener('blur', leave)
    }
  }, [])

  return (
    <CartProvider>
      {introOn && <Intro onReveal={() => setRevealed(true)} onDone={() => setIntroOn(false)} />}
      <Nav />
      <main>
        <Hero start={revealed} />
        <Marquee />
        <Duo />
        <Collection />
        <Showcase />
        <KitBuilder />
      </main>
      <Final />
      <CartDrawer />
    </CartProvider>
  )
}
