import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, useGSAP)
// no celular a barra de endereço some/aparece ao rolar; não recalcular tudo por isso evita pulos no pin
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger, useGSAP }

/** respeita quem pediu menos animação no sistema */
export const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

let lenis: Lenis | null = null

/** liga a rolagem suave e sincroniza com o ScrollTrigger */
export function startLenis() {
  if (reducedMotion || lenis) return lenis
  lenis = new Lenis({
    // lerp: a página "persegue" a posição da roda aos poucos, sem acumular embalo.
    // (com duration, vários giros seguidos somavam e a página disparava depois do hero)
    lerp: 0.075,
    // cada giro da roda anda menos que o normal (o Windows manda pulos grandes)
    wheelMultiplier: 0.82,
    // LIMITE DE VELOCIDADE: a página só pode ficar até 23% da tela "atrasada" em relação à roda.
    // Girar a roda rápido (ou touchpad/roda livre, que mandam dezenas de eventos) não acumula
    // um destino lá na frente; a rolagem fica com velocidade máxima de ~900px/s.
    virtualScroll: (data) => {
      if (!lenis) return true
      const lead = lenis.targetScroll - lenis.animatedScroll
      const max = innerHeight * 0.23
      data.deltaY = Math.max(-max - lead, Math.min(max - lead, data.deltaY))
      return true
    },
  })
  // imagens que carregam depois mudam a altura da página; sem recalcular,
  // as animações de scroll ficam fora do lugar e a rolagem parece dar "saltos"
  let timer = 0
  const refresh = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => ScrollTrigger.refresh(), 200)
  }
  document.addEventListener('load', (e) => e.target instanceof HTMLImageElement && refresh(), true)
  window.addEventListener('load', refresh)
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis?.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}

export const getLenis = () => lenis

/** A cena 3D avisa quando está pronta. Guardar isso numa promise (e não só num evento)
 *  evita que a intro perca o aviso se o 3D ficar pronto antes dela começar a escutar. */
let resolve3D: () => void = () => {}
export const ready3D = new Promise<void>((r) => (resolve3D = r))
export const mark3DReady = () => resolve3D()

/** rola até uma seção (usado pelos links do menu) */
export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: -64, duration: 1.4 })
  else el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
}
