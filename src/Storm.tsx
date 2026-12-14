import { useEffect, useRef } from 'react'

// Low-frequency ambient layer. The center stays clear so the pack is legible.
export function Storm() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const bounds = canvas.parentElement!
    let frame = 0
    let last = -100
    let active = false
    const enter = () => { active = true }
    const leave = () => { active = false }
    const draw = (now: number) => {
      if (!reduced.matches) frame = requestAnimationFrame(draw)
      if (now - last < 40 && !reduced.matches) return
      last = now
      const time = reduced.matches ? 0 : now / 1000
      ctx.setTransform(1.5,0,0,1.5,600,450)
      ctx.clearRect(-400,-300,800,600)
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 1; i <= 105; i++) {
        const x = (i * 389.13) % 714 - 357 + 15 * Math.cos(time * .41 + i)
        const y = 270 - (i * 193.5 + time * (i % 16 + 9)) % 540
        const r = i % 6 ? .9 : 1.65
        ctx.fillStyle = i % 4 ? '#68bfff' : '#ffd281'
        ctx.globalAlpha = (.5 + .42 * Math.cos(time * 2 + i)) * (1 - Math.abs(y) / 275)
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
        if (r > 1) {
          ctx.fillRect(x - 6, y, 12, .6)
          ctx.fillRect(x, y - 6, .6, 12)
        }
      }
      // Forked discharges follow two different angular paths behind the cards.
      ctx.save()
      ctx.lineJoin = 'round'
      for (let i = 0; i < 4; i++) {
        const a = [-.6, .87, 2.54, 3.92][i]
        const pulse = Math.pow(.5 + .5 * Math.sin(2.3 * time + i * 1.6), 6)
        const intensity = .16 + (active ? .64 : .4) * pulse
        const seed = Math.floor(time * (active ? 6 : 3)) + i
        ctx.beginPath()
        for (let j = 0; j < 22; j++) {
          const t = j / 21
          const d = 110 + t * (i % 2 ? 193 : 275)
          const offset = (Math.sin(2.18 * j + i) * 18 + Math.cos(j * 1.8 + seed) * 9) * (1 - t * .5)
          const x = d * Math.cos(a) - offset * Math.sin(a)
          const y = d * Math.sin(a) + offset * Math.cos(a)
          ctx.lineTo(x, y)
          if (j % 8 === 2) {
            const dir = i % 2 ? -1 : 1
            ctx.lineTo(x + 10 * dir, y - 26)
            ctx.lineTo(x + 18 * dir, y - 22)
            ctx.lineTo(x + 36 * dir, y - 53)
            ctx.moveTo(x, y)
          }
        }
        ctx.globalAlpha = intensity
        ctx.shadowBlur = 16
        ctx.shadowColor = '#008aff'
        ctx.strokeStyle = '#269bff'
        ctx.lineWidth = 3.5
        ctx.stroke()
        ctx.lineWidth = 1.25
        ctx.strokeStyle = '#d0fbff'
        ctx.stroke()
      }
      ctx.restore()
    }
    const restart = () => { cancelAnimationFrame(frame); draw(performance.now()) }
    bounds.addEventListener('pointerenter', enter)
    bounds.addEventListener('pointerleave', leave)
    reduced.addEventListener('change', restart)
    restart()
    return () => {
      cancelAnimationFrame(frame)
      bounds.removeEventListener('pointerenter', enter)
      bounds.removeEventListener('pointerleave', leave)
      reduced.removeEventListener('change', restart)
    }
  }, [])
  return <canvas className="storm" ref={ref} width="1200" height="900" aria-hidden="true"/>
}
