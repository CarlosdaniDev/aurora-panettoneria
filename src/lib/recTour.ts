import { getLenis } from './motion'

/** Modo gravação: abra o site com ?rec no fim do link.
 *  Esconde dicas e cursor e faz um passeio automático, suave e sempre igual pelo site,
 *  pra gravar a tela sem depender da mão no scroll. */
export const recMode = typeof location !== 'undefined' && new URLSearchParams(location.search).has('rec')

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const ease = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2 // easeInOutSine: começa e termina macio

function scrollTo(id: string, seconds: number) {
  return new Promise<void>((done) => {
    const lenis = getLenis()
    const el = document.getElementById(id)
    if (!lenis || !el) return done()
    lenis.scrollTo(el, { duration: seconds, easing: ease, force: true, onComplete: () => done() })
  })
}

const click = (sel: string) => document.querySelector<HTMLElement>(sel)?.click()

let running = false
export async function runTour() {
  if (running) return
  running = true
  await wait(1800) // deixa a entrada do hero terminar
  await scrollTo('duo', 8) // passa pelo hero: a tampa abre e o panetone sai da caixa
  await wait(1800)
  await scrollTo('colecao', 4)
  await wait(2600)
  await scrollTo('vitrine', 3.5)
  await wait(1500)
  for (let i = 0; i < 2; i++) {
    click('#vitrine button[aria-label="Próximo"]')
    await wait(2300)
  }
  await scrollTo('kit', 3.5)
  await wait(1200)
  click('#kit .panel [data-pick]') // coloca mais um panetone na caixa
  await wait(1600)
  click('#kit [data-wrap]') // embrulha
  await wait(4200)
  await scrollTo('final', 4)
  await wait(3000)
  running = false
}
