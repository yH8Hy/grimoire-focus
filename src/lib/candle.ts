import type { TimerState } from '../types'
import { getMeltRatio } from './timer'

interface Particle {
  x: number; y: number
  vx: number; vy: number
  life: number; maxLife: number
  size: number
}

interface CandleRenderState {
  particles: Particle[]
  t: number  // monotonic frame counter for noise
  burstActive: boolean
  burstFrame: number
}

function noise(t: number, freq: number): number {
  return Math.sin(t * freq * 0.05) * 0.5 + Math.sin(t * freq * 0.13) * 0.5
}

export interface CandleRenderer {
  start: () => void
  stop:  () => void
}

export function createCandleRenderer(
  canvas: HTMLCanvasElement,
  getTimer: () => TimerState,
  reducedMotion: boolean,
): CandleRenderer {
  let rafId = 0
  const rs: CandleRenderState = {
    particles:   [],
    t:           0,
    burstActive: false,
    burstFrame:  0,
  }
  let prevPhase = getTimer().phase

  function spawnParticle(cx: number, flameY: number): void {
    rs.particles.push({
      x:       cx + (Math.random() - 0.5) * 10,
      y:       flameY - 5,
      vx:      (Math.random() - 0.5) * 0.8,
      vy:      -(Math.random() * 1.2 + 0.4),
      life:    0,
      maxLife: 60 + Math.random() * 40,
      size:    1.5 + Math.random() * 1.5,
    })
  }

  function draw(): void {
    const timer = getTimer()
    const { phase } = timer

    // Trigger burst on completion
    if (phase === 'completed' && prevPhase !== 'completed') {
      rs.burstActive = true
      rs.burstFrame  = 0
    }
    prevPhase = phase

    const W = canvas.width
    const H = canvas.height
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, W, H)

    // ── Background vignette ──
    const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, H * 0.75)
    vignette.addColorStop(0, 'rgba(22,18,36,0)')
    vignette.addColorStop(1, 'rgba(11,9,18,0.7)')
    ctx.fillStyle = vignette
    ctx.fillRect(0, 0, W, H)

    const melt   = getMeltRatio(timer)
    const baseX  = W / 2
    const baseY  = H - 20
    const maxWaxH = H * 0.52
    const waxH   = maxWaxH * melt
    const waxW   = W * 0.18
    const waxTop = baseY - waxH

    // ── Wax glow on base ──
    const waxGlow = ctx.createRadialGradient(baseX, baseY, 0, baseX, baseY, waxW * 1.4)
    waxGlow.addColorStop(0, 'rgba(212,175,55,0.15)')
    waxGlow.addColorStop(1, 'rgba(212,175,55,0)')
    ctx.fillStyle = waxGlow
    ctx.fillRect(0, 0, W, H)

    // ── Wax column ──
    const waxGrad = ctx.createLinearGradient(baseX - waxW, waxTop, baseX + waxW, baseY)
    waxGrad.addColorStop(0,    '#c4a882')
    waxGrad.addColorStop(0.35, '#f5e6c8')
    waxGrad.addColorStop(0.65, '#e8d4a8')
    waxGrad.addColorStop(1,    '#a8926a')

    ctx.beginPath()
    // Slight melt drip curves
    const drip1 = noise(rs.t, 1.1) * 4
    const drip2 = noise(rs.t, 0.9) * 4
    ctx.moveTo(baseX - waxW, baseY)
    ctx.lineTo(baseX - waxW + drip1, waxTop + 6)
    ctx.quadraticCurveTo(baseX - waxW / 2, waxTop, baseX, waxTop)
    ctx.quadraticCurveTo(baseX + waxW / 2, waxTop, baseX + waxW + drip2, waxTop + 6)
    ctx.lineTo(baseX + waxW, baseY)
    ctx.closePath()
    ctx.fillStyle = waxGrad
    ctx.fill()

    // Wax highlight edge
    ctx.beginPath()
    ctx.moveTo(baseX - waxW + 4, baseY)
    ctx.lineTo(baseX - waxW + 4, waxTop + 8)
    ctx.strokeStyle = 'rgba(255,245,220,0.3)'
    ctx.lineWidth = 2
    ctx.stroke()

    // Wick
    if (melt > 0) {
      ctx.beginPath()
      ctx.moveTo(baseX, waxTop + 2)
      ctx.lineTo(baseX, waxTop - 10)
      ctx.strokeStyle = '#3a2e25'
      ctx.lineWidth = 2.5
      ctx.stroke()
    }

    if (phase === 'idle' || melt === 0) {
      if (melt > 0) {
        // Subtle dormant ember glow on wick tip
        const spark = ctx.createRadialGradient(baseX, waxTop - 10, 0, baseX, waxTop - 10, 14)
        spark.addColorStop(0, 'rgba(245,158,11,0.55)')
        spark.addColorStop(1, 'rgba(245,158,11,0)')
        ctx.fillStyle = spark
        ctx.beginPath()
        ctx.arc(baseX, waxTop - 10, 14, 0, Math.PI * 2)
        ctx.fill()
      }
      rs.t++
      return
    }

    // ── Flame ──
    const flickerX = reducedMotion ? 0 : noise(rs.t, 7.3) * 4
    const flickerY = reducedMotion ? 0 : noise(rs.t, 5.1) * 3
    const flameH   = reducedMotion ? 36 : 32 + noise(rs.t, 9.7) * 8
    const flameW   = reducedMotion ? 12 : 10 + noise(rs.t, 6.2) * 4
    const flameX   = baseX + flickerX
    const flameY   = waxTop - flameH

    // Outer glow
    const outerGlow = ctx.createRadialGradient(flameX, waxTop - 10, 0, flameX, waxTop - 10, flameH * 1.4)
    outerGlow.addColorStop(0,   'rgba(245,158,11,0.35)')
    outerGlow.addColorStop(0.5, 'rgba(245,158,11,0.12)')
    outerGlow.addColorStop(1,   'rgba(245,158,11,0)')
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = outerGlow
    ctx.beginPath()
    ctx.ellipse(flameX, waxTop - flameH * 0.4, flameW * 2.2, flameH * 1.2 + flickerY, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'

    // Flame body
    ctx.beginPath()
    ctx.moveTo(flameX, flameY - 4)
    ctx.bezierCurveTo(
      flameX + flameW, flameY + flameH * 0.3,
      flameX + flameW * 0.6, waxTop - 2,
      flameX, waxTop,
    )
    ctx.bezierCurveTo(
      flameX - flameW * 0.6, waxTop - 2,
      flameX - flameW, flameY + flameH * 0.3,
      flameX, flameY - 4,
    )
    const flameGrad = ctx.createLinearGradient(flameX, flameY - 4, flameX, waxTop)
    flameGrad.addColorStop(0,    '#fff7e0')
    flameGrad.addColorStop(0.3,  '#fff0a0')
    flameGrad.addColorStop(0.65, '#f59e0b')
    flameGrad.addColorStop(1,    '#e11d48')
    ctx.fillStyle = flameGrad
    ctx.fill()

    // Inner bright core
    ctx.beginPath()
    ctx.ellipse(flameX, waxTop - 8, flameW * 0.35, flameH * 0.4, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,252,230,0.85)'
    ctx.fill()

    // ── Ember particles ──
    if (!reducedMotion && phase === 'running') {
      if (Math.random() < 0.25) spawnParticle(flameX, flameY)
      rs.particles = rs.particles.filter(p => p.life < p.maxLife)
      for (const p of rs.particles) {
        p.x  += p.vx
        p.y  += p.vy
        p.vy -= 0.015
        p.life++
        const alpha = Math.max(0, 1 - p.life / p.maxLife)
        const radius = Math.max(0, p.size * alpha)
        if (radius <= 0) continue
        ctx.beginPath()
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(245,158,11,${alpha.toFixed(2)})`
        ctx.fill()
      }
    }

    // ── Gold rune burst on completion ──
    if (rs.burstActive) {
      const progress = rs.burstFrame / 60
      const alpha    = Math.max(0, 1 - progress)
      const runes    = ['᛭', '☽', '✦', '⊕', '⍟', '᛫', '☿', '♄']
      ctx.font = `${14 + progress * 24}px serif`
      ctx.textAlign = 'center'
      runes.forEach((r, i) => {
        const angle = (i / runes.length) * Math.PI * 2
        const radius = progress * W * 0.42
        const rx = baseX + Math.cos(angle) * radius
        const ry = H / 2 + Math.sin(angle) * radius
        ctx.fillStyle = `rgba(212,175,55,${alpha.toFixed(2)})`
        ctx.fillText(r, rx, ry)
      })
      rs.burstFrame++
      if (rs.burstFrame > 70) rs.burstActive = false
    }

    rs.t++
  }

  function loop(): void {
    draw()
    rafId = requestAnimationFrame(loop)
  }

  return {
    start() { rafId = requestAnimationFrame(loop) },
    stop()  { cancelAnimationFrame(rafId) },
  }
}
