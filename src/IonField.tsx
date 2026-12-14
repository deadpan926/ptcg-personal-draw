import { useEffect, useRef } from 'react'

// Milliseconds from the instant the pack appears. All paths use a 240-unit pack width.
export const tearDuration = 1700
const ripStart = 310
const ripEnd = 930
type Mode = 'tear' | 'card' | 'foil'
export type TearPoint = { x: number, y: number }
const clamp = (n: number) => Math.max(0, Math.min(1, n))

// Stable trajectories on replay, independent of the random draws in pack.ts.
function noise(n: number) {
  const value = Math.sin(n * 12.9898 + 7.2) * 43758.5453
  return value - Math.floor(value)
}

function particles(mode: Mode, seam: number, tone: string, origin: number) {
  const tear = mode === 'tear'
  const loud = mode !== 'card'
  return Array.from({ length: tear ? 150 : loud ? 196 : 42 }, (_, i) => {
    const along = noise(i * 7)
    const angle = noise(i * 7 + 1) * Math.PI * 2
    const speed = (loud ? 220 : 160) + noise(i * 7 + 2) * (loud ? 340 : 135)
    const drifting = !tear && i % 4 === 0
    return {
      x: tear ? (along - .5) * 240 : Math.cos(angle) * (drifting ? 170 : 85),
      y: tear ? seam : Math.sin(angle) * (drifting ? 170 : 105),
      vx: drifting ? 24 * Math.sin(angle) : Math.cos(angle) * speed,
      vy: drifting ? -120 : Math.sin(angle) * speed - (tear ? 130 : 0),
      start: tear ? ripStart + Math.abs(along - origin) / Math.max(origin, 1 - origin) * (ripEnd - ripStart) : 165 + along * (drifting ? 690 : 145),
      life: drifting ? 1450 : 460 + noise(i * 7 + 3) * (tear ? 345 : 670),
      color: ['#ffffff', tone, '#91dbff', tone, '#ffe1a1'][i % 5],
      radius: .65 + noise(i * 7 + 4) * 1.7,
      streak: !drifting && i % 3 === 0,
    }
  })
}

function arc(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number,
  seed: number, strength: number, color: string) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (let j = 1; j <= 24; j++) {
    const t = j / 24
    const offset = (noise(seed + j) - .5) * Math.sin(Math.PI * t) * .16
    ctx.lineTo(x + dx * t - dy * offset, y + dy * t + dx * offset)
  }
  ctx.strokeStyle = color
  ctx.globalAlpha = strength * .19
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.globalAlpha = strength
  ctx.strokeStyle = '#e8fbff'
  ctx.lineWidth = 1.25
  ctx.stroke()
}

export function IonField({ mode, point }: { mode: Mode, point?: TearPoint }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current!
    const stage = el.parentElement!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return
    const ctx = el.getContext('2d')
    if (!ctx) return
    const tear = mode === 'tear'
    const origin = point?.x ?? 0
    const tone = tear ? '#68dfff' : getComputedStyle(stage).getPropertyValue('--tone').trim()
    let frame: number
    let seam = 0
    let sparks: ReturnType<typeof particles>
    function resize() {
      // Cap the backing buffer on high-DPI phones and keep drawing in pack units.
      el.width = el.height = Math.min(1500, Math.round(el.clientWidth * window.devicePixelRatio))
      seam = 240 * ((point?.y ?? .1) - .5) * stage.clientHeight / Math.max(1, stage.clientWidth)
      sparks = particles(mode, seam, tone, origin)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    const start = performance.now()
    const draw = (now: number) => {
      const time = Math.max(0, now - start - (tear ? 0 : 240))
      ctx.setTransform(el.width / 960, 0, 0, el.height / 960, el.width / 2, el.height / 2)
      ctx.clearRect(-480, -480, 960, 960)
      if (motion.matches || time > (tear ? tearDuration : 2400)) {
        observer.disconnect()
        return
      }
      ctx.globalCompositeOperation = 'lighter'
      const seed = Math.floor(time / 50) * 25
      if (tear) {
        const p = clamp((time - ripStart) / (ripEnd - ripStart))
        const distance = p * Math.max(origin, 1 - origin)
        const left = clamp(origin - distance)
        const right = clamp(origin + distance)
        stage.style.setProperty('--left', left * 100 + '%')
        stage.style.setProperty('--right', right * 100 + '%')
        stage.style.setProperty('--bend', (p * 16 + Math.sin(p * Math.PI) * 13) + 'deg')
        const strength = clamp(time / ripStart) * clamp((ripEnd + 190 - time) / 190)
        if (strength) arc(ctx, left * 240 - 120, seam, (right - left) * 240, 0, seed, strength, tone)
        for (const side of left === right ? [left] : [left, right]) {
          if (!strength) break
          const x = side * 240 - 120
          for (let i = 0; i < 3; i++) {
            const a = noise(seed + 40 * i) * Math.PI * 2
            arc(ctx, x, seam, Math.cos(a) * 86, Math.sin(a) * 76, seed + 37 * i, strength * .8, tone)
          }
          const glow = ctx.createRadialGradient(x, seam, 0, x, seam, 85)
          glow.addColorStop(0, 'white')
          glow.addColorStop(.16, '#6af6ffba')
          glow.addColorStop(1, '#157fff00')
          ctx.globalAlpha = strength
          ctx.fillStyle = glow
          ctx.fillRect(x - 85, seam - 85, 170, 170)
        }
      } else if (mode === 'foil' && time > 195 && time < 700) {
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4
          arc(ctx, 0, 0, Math.cos(a) * 325, Math.sin(a) * 336, seed + i * 31, (700 - time) / 630, tone)
        }
      }
      for (const s of sparks) {
        const t = (time - s.start) / s.life
        if (t <= 0 || t >= 1) continue
        const travel = 1 - (1 - t) ** 3
        const x = s.x + s.vx * travel * .75
        const y = s.y + s.vy * travel * .75 + (tear ? t * t * 210 : 0)
        ctx.globalAlpha = Math.min(1, t * 14) * (1 - t) ** 1.4
        if (s.streak) {
          ctx.strokeStyle = s.color
          ctx.lineWidth = s.radius * .7
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x - s.vx * .09 * (1 - t), y - s.vy * .09 * (1 - t))
          ctx.stroke()
        } else {
          ctx.fillStyle = s.color
          const radius = s.radius * (1 - t * .6)
          ctx.beginPath()
          ctx.arc(x, y, radius, 0, 2 * Math.PI)
          ctx.fill()
          ctx.globalAlpha *= .28
          ctx.fillRect(x - radius * 4, y - .5, 8 * radius, 1)
          ctx.fillRect(x - .5, y - radius * 4, 1, 8 * radius)
        }
      }
      frame = requestAnimationFrame(draw)
    }
    resize()
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [mode, point])
  return <canvas className="ion-field" ref={canvas} aria-hidden="true"/>
}
