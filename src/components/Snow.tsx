'use client'

import { useEffect, useRef } from 'react'

type Flake = {
  x: number
  y: number
  r: number
  vy: number
  vx: number
  phase: number
  sway: number
  alpha: number
}

/**
 * Медленно падающий снег поверх страницы: canvas, ~70 снежинок, без влияния
 * на клики (pointer-events: none). Идёт только первые SHOW_MS миллисекунд
 * после загрузки и плавно гаснет, чтобы не отвлекать при чтении вакансий.
 * Отключается при prefers-reduced-motion, на узких экранах частиц меньше.
 */
const SHOW_MS = 5000
const FADE_MS = 700

export function Snow() {
  const ref = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let started = 0
    let w = 0
    let h = 0
    let dpr = 1
    let flakes: Flake[] = []

    const make = (count: number): Flake[] =>
      Array.from({ length: count }, () => {
        const r = 0.8 + Math.random() * 2.2
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r,
          vy: 0.25 + r * 0.22 + Math.random() * 0.25,
          vx: -0.16 + Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2,
          sway: 0.4 + Math.random() * 1.1,
          alpha: 0.35 + Math.random() * 0.45,
        }
      })

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const target = w < 720 ? 36 : w < 1100 ? 55 : 70
      if (flakes.length !== target) flakes = make(target)
    }

    const draw = (now: number) => {
      if (!started) started = now
      const elapsed = now - started
      // после SHOW_MS снег гаснет и полностью останавливается
      const fade = elapsed <= SHOW_MS ? 1 : Math.max(0, 1 - (elapsed - SHOW_MS) / FADE_MS)
      if (fade === 0) {
        ctx.clearRect(0, 0, w, h)
        canvas.style.display = 'none'
        return
      }
      ctx.clearRect(0, 0, w, h)
      for (const f of flakes) {
        f.phase += 0.01
        f.x += f.vx + Math.sin(f.phase) * f.sway * 0.25
        f.y += f.vy

        if (f.y - f.r > h) {
          f.y = -f.r * 2
          f.x = Math.random() * w
        }
        if (f.x < -f.r) f.x = w + f.r
        if (f.x > w + f.r) f.x = -f.r

        // мягкая голубая тень: белая снежинка остаётся видимой и на белом фоне
        ctx.save()
        ctx.globalAlpha = f.alpha * fade
        ctx.shadowColor = 'rgba(74, 112, 168, 0.65)'
        ctx.shadowBlur = 4
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()

        ctx.beginPath()
        ctx.globalAlpha = Math.min(1, f.alpha * 1.15) * fade
        ctx.strokeStyle = 'rgba(104, 140, 190, 1)'
        ctx.lineWidth = 0.9
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      raf = window.requestAnimationFrame(draw)
    }

    resize()
    raf = window.requestAnimationFrame(draw)
    window.addEventListener('resize', resize)

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={ref} className="snow" aria-hidden="true" />
}
