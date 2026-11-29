/*
  Efeitos sonoros gerados na hora com Web Audio: nenhum arquivo para baixar.
  Só tocam depois de um clique (o navegador exige isso) e podem ser desligados.
*/

let ctx: AudioContext | null = null
let muted = false
try {
  muted = localStorage.getItem('aurora-som') === 'off'
} catch {
  /* sem localStorage: segue com som */
}

export const isMuted = () => muted
export function setMuted(v: boolean) {
  muted = v
  try {
    localStorage.setItem('aurora-som', v ? 'off' : 'on')
  } catch {
    /* ignora */
  }
}

function audio() {
  if (muted) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** papel de presente amassando: ruído filtrado com "estalos" aleatórios */
export function paper(duration = 0.7) {
  const a = audio()
  if (!a) return
  const len = Math.floor(a.sampleRate * duration)
  const buf = a.createBuffer(1, len, a.sampleRate)
  const data = buf.getChannelData(0)
  let crackle = 0
  for (let i = 0; i < len; i++) {
    if (Math.random() < 0.0025) crackle = 0.6 + Math.random() * 0.4 // um estalo novo
    crackle *= 0.9965
    const fade = 1 - i / len
    data[i] = (Math.random() * 2 - 1) * (0.08 + crackle) * fade
  }
  const src = a.createBufferSource()
  src.buffer = buf
  const band = a.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 3200
  band.Q.value = 0.7
  const gain = a.createGain()
  gain.gain.value = 0.35
  src.connect(band).connect(gain).connect(a.destination)
  src.start()
}

/** sininho: duas notas agudas que somem devagar */
export function chime() {
  const a = audio()
  if (!a) return
  const t = a.currentTime
  for (const [freq, delay] of [[1318.5, 0], [1975.5, 0.09]] as const) {
    const osc = a.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    const g = a.createGain()
    g.gain.setValueAtTime(0, t + delay)
    g.gain.linearRampToValueAtTime(0.16, t + delay + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + 1.2)
    osc.connect(g).connect(a.destination)
    osc.start(t + delay)
    osc.stop(t + delay + 1.3)
  }
}

/** "pop" curto quando um panetone entra na caixa */
export function pop() {
  const a = audio()
  if (!a) return
  const t = a.currentTime
  const osc = a.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(620, t)
  osc.frequency.exponentialRampToValueAtTime(260, t + 0.12)
  const g = a.createGain()
  g.gain.setValueAtTime(0.18, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15)
  osc.connect(g).connect(a.destination)
  osc.start(t)
  osc.stop(t + 0.16)
}
