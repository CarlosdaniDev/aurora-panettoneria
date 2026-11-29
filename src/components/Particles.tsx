import { useEffect, useRef } from 'react'
import { reducedMotion } from '../lib/motion'

type Opts = { count: number; bokeh: number; crumbs: number; speed: number; className?: string; paused?: boolean }
type P = { kind: 'b' | 'c' | 's'; x: number; y: number; r: number; vx: number; vy: number; a: number; rot: number; vr: number; hue: string }

/** Canvas com bokeh dourado, migalhas e neve. Pausa sozinho fora da tela. */
export default function Particles({ count, bokeh, crumbs, speed, className = '', paused = false }: Opts) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    if (!cv || reducedMotion || paused) return
    const ctx = cv.getContext('2d')!
    let W = 0, H = 0, raf = 0, visible = true
    let parts: P[] = []

    // celular: metade das partículas
    const total = Math.round(count * (innerWidth < 700 ? 0.5 : 1))
    // bokeh desenhado uma vez só em canvas pequenos; depois é só drawImage (bem mais barato)
    const sprites: Record<string, HTMLCanvasElement> = {}
    for (const hue of ['242,193,78', '255,120,120']) {
      const sp = document.createElement('canvas')
      sp.width = sp.height = 64
      const c = sp.getContext('2d')!
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, `rgba(${hue},1)`)
      g.addColorStop(1, `rgba(${hue},0)`)
      c.fillStyle = g
      c.fillRect(0, 0, 64, 64)
      sprites[hue] = sp
    }

    const make = (init: boolean): P => {
      const k = Math.random()
      const kind = k < bokeh ? 'b' : k < bokeh + crumbs ? 'c' : 's'
      return {
        kind,
        x: Math.random() * W,
        y: init ? Math.random() * H : kind === 'b' ? H + 40 : -20,
        r: kind === 'b' ? 8 + Math.random() * 30 : kind === 'c' ? 1.5 + Math.random() * 3.5 : 1 + Math.random() * 2.2,
        vy: kind === 'b' ? -(0.15 + Math.random() * 0.35) : (0.4 + Math.random() * 1.4) * speed,
        vx: (Math.random() - 0.5) * 0.4,
        a: kind === 'b' ? 0.08 + Math.random() * 0.22 : 0.5 + Math.random() * 0.5,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 0.06,
        hue: Math.random() < 0.5 ? '242,193,78' : '255,120,120',
      }
    }
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2)
      W = cv.clientWidth; H = cv.clientHeight
      cv.width = W * d; cv.height = H * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
      if (!parts.length) parts = Array.from({ length: total }, () => make(true))
    }
    const draw = () => {
      raf = requestAnimationFrame(draw)
      if (!visible) return
      ctx.clearRect(0, 0, W, H)
      parts.forEach((q, i) => {
        q.x += q.vx; q.y += q.vy; q.rot += q.vr
        if (q.y > H + 40 || q.y < -60) parts[i] = make(false)
        if (q.kind === 'b') {
          ctx.globalAlpha = q.a
          ctx.drawImage(sprites[q.hue], q.x - q.r, q.y - q.r, q.r * 2, q.r * 2)
          ctx.globalAlpha = 1
        } else if (q.kind === 'c') {
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot)
          ctx.fillStyle = `rgba(226,160,70,${q.a})`
          ctx.beginPath()
          ctx.moveTo(-q.r, -q.r * 0.6); ctx.lineTo(q.r, -q.r * 0.8); ctx.lineTo(q.r * 0.7, q.r); ctx.lineTo(-q.r * 0.9, q.r * 0.5)
          ctx.fill(); ctx.restore()
        } else {
          ctx.fillStyle = `rgba(255,243,220,${q.a * 0.8})`
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill()
        }
      })
    }
    const ro = new ResizeObserver(size)
    ro.observe(cv)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(cv)
    size(); draw()
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [count, bokeh, crumbs, speed, paused])

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full ${className}`} />
}
