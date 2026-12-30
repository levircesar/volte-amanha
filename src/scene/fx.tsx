import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { on } from '../game/bus.ts'
import { CENAS } from '../game/abertura.ts'
import { clamp } from './kit.tsx'

const mq = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')

/** Relógio visual compartilhado. dt já vem limitado e zera durante o hit-stop. */
export const fx = { dt: 0, t: 0, stop: 0, trauma: 0, flash: 0, lastFlash: -9, hopId: 0, hopPow: 0, reduced: mq?.matches ?? false }

/** Clarão curto com intervalo mínimo de 0,45 s (sempre abaixo de 3 por segundo). */
function flash(power: number) {
  if (fx.reduced || fx.t - fx.lastFlash < 0.45) return
  fx.lastFlash = fx.t; fx.flash = power
}

export function FxClock() {
  useEffect(() => {
    const h = () => { fx.reduced = mq?.matches ?? false }
    mq?.addEventListener('change', h)
    const offs = [
      on('impact', p => {
        const big = p.crit || p.rarity === 'dourado' || p.rarity === 'amaldicoado'
        fx.stop = p.quality === 'falhou' ? 0.02 : 0.05
        const base = p.quality === 'perfeito' ? 0.5 : p.quality === 'falhou' ? 0.2 : 0.34
        fx.trauma = clamp(fx.trauma * 0.5 + base + Math.min(p.combo, 10) * 0.02 + (big ? 0.25 : 0), 0, 1)
        fx.hopId++; fx.hopPow = base + (big ? 0.35 : 0) + Math.min(p.combo, 10) * 0.02
        if (p.quality === 'perfeito') flash(big ? 1 : 0.6)
      }),
      on('encosta', t => { fx.trauma = Math.max(fx.trauma, t === 'papel' ? 0.42 : 0.22); fx.hopId++; fx.hopPow = t === 'papel' ? 0.7 : 0.35 }),
      on('abertura', n => { if (n >= CENAS.length - 1) fx.trauma = 0.9; else if (n === 5) fx.trauma = Math.max(fx.trauma, 0.4) }),
      on('bossStart', () => { fx.trauma = Math.max(fx.trauma, 0.55) }),
      on('eventHit', () => { fx.trauma = Math.max(fx.trauma, 0.2) }), on('carimboFinal', () => { fx.trauma = 1 }),
      on('systemHit', () => { fx.trauma = Math.max(fx.trauma, 0.28) }),
    ]
    return () => { mq?.removeEventListener('change', h); offs.forEach(f => f()) }
  }, [])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05)
    if (fx.stop > 0) { fx.stop -= dt; fx.dt = 0; return }
    fx.dt = dt; fx.t += dt
    fx.trauma = Math.max(0, fx.trauma - dt * 1.9)
    fx.flash *= Math.exp(-7 * dt)
  }, -100)
  return null
}
