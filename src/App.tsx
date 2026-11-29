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

export default function App() {
  const [introOn, setIntroOn] = useState(!reducedMotion)
  const [revealed, setRevealed] = useState(reducedMotion)
  // o 3D só é montado durante a pausa do logo na intro (montar = compilar shaders, pesado)
  const [mount3D, setMount3D] = useState(reducedMotion)

  // rolagem suave, parada enquanto a intro está na tela
  useEffect(() => {
    const lenis = startLenis()
    if (introOn) lenis?.stop()
    else {
      lenis?.start()
      ScrollTrigger.refresh()
    }
  }, [introOn])

  // botões "magnéticos": puxam um pouco na direção do cursor e voltam com efeito de mola
  useEffect(() => {
    if (reducedMotion || !matchMedia('(pointer: fine)').matches) return
    let current: HTMLElement | null = null
    const release = (el: HTMLElement) => gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,.4)' })
    const move = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>('.btn-gold, .btn-ghost, .round')
      if (current && current !== el) release(current)
      current = el
      if (!el) return
      const r = el.getBoundingClientRect()
      const x = (e.clientX - (r.left + r.width / 2)) * 0.3
      const y = (e.clientY - (r.top + r.height / 2)) * 0.4
      gsap.to(el, { x, y, duration: 0.35, ease: 'power3.out' })
    }
    document.addEventListener('pointermove', move)
    return () => document.removeEventListener('pointermove', move)
  }, [])

  return (
    <CartProvider>
      {introOn && <Intro onHold={() => setMount3D(true)} onReveal={() => { setMount3D(true); setRevealed(true) }} onDone={() => setIntroOn(false)} />}
      <Nav />
      <main>
        <Hero start={revealed} mount3D={mount3D || !introOn} />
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
