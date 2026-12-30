import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { on } from '../game/bus.ts'
import { live, useGame } from '../game/engine.ts'
import { fx } from './fx.tsx'
import { G, PAPER_H, PAPER_W, clamp, px, rnd, smooth, useWide } from './kit.tsx'

/** Fichas extras do clique: esperam em leque sob o papel principal e, na carimbada, voam todas para os resolvidos. */
const LEQUE = 26, VOANDO = 110, N = LEQUE + VOANDO, o = new THREE.Object3D(), TONS = ['#fbf6e8', '#f0e6cd', '#fffdf5', '#f7dfd2', '#e4ecf7']
const lugarNoLeque = (i: number) => { // alterna os lados e vai abrindo
  const l = i % 2 ? 1 : -1, k = Math.floor(i / 2), h = Math.sin(i * 12.9)
  return { x: l * (0.16 + k * 0.075), z: -0.1 + h * 0.16 - k * 0.012, r: -l * (0.06 + k * 0.045) + h * 0.05 }
}
export function Leva() {
  const k = useWide(), folhas = useRef<THREE.InstancedMesh>(null), selos = useRef<THREE.InstancedMesh>(null)
  const w = useMemo(() => ({ x: new Float32Array(VOANDO), z: new Float32Array(VOANDO), r: new Float32Array(VOANDO), t: new Float32Array(VOANDO).fill(9), vx: new Float32Array(VOANDO), alto: new Float32Array(VOANDO), prox: 0, chega: 1 }), [])
  useEffect(() => {
    const m = folhas.current!, c = new THREE.Color()
    for (let i = 0; i < N; i++) m.setColorAt(i, c.set(TONS[i % 5]!))
    m.instanceColor!.needsUpdate = true
    const lancar = (n: number) => {
      for (let i = 0; i < n; i++) {
        const j = w.prox++ % VOANDO, p = lugarNoLeque(i % LEQUE)
        w.x[j] = p.x; w.z[j] = p.z; w.r[j] = p.r; w.t[j] = -0.02 - i * Math.min(0.018, 0.35 / n); w.vx[j] = p.x * rnd(2.2, 1.2); w.alto[j] = rnd(1.15, 0.45)
      }
    }
    const offs = [
      on('impact', e => { if (e.quality !== 'falhou') { lancar(Math.min(fx.reduced ? 10 : 40, e.total - 1)); w.chega = -1 } }),
      on('newDoc', () => { w.chega = 0 }),
    ]
    return () => offs.forEach(f => f())
  }, [w])
  useFrame(() => {
    const m = folhas.current, s = selos.current; if (!m || !s) return
    if (w.chega >= 0) w.chega = Math.min(1, w.chega + fx.dt / 0.3)
    const espera = Math.min(LEQUE, Math.round(useGame.getState().stats.people) - 1), aperta = live.phase === 'slamming' ? 0.5 : 1
    for (let i = 0; i < N; i++) {
      let marca = 0
      if (i < LEQUE) {
        const p = lugarNoLeque(i), e = w.chega < 0 || i >= espera ? 0 : smooth(clamp(w.chega * 1.6 - i / LEQUE * 0.6))
        o.position.set(p.x * e, (0.004 + (LEQUE - i) * 0.0005 + (1 - e) * 0.25) * aperta, p.z - (1 - e) * 1.8); o.rotation.set(0, p.r * e, 0); o.scale.set(PAPER_W * e, 0.006, PAPER_H * e)
      } else {
        const j = i - LEQUE, a = w.t[j]! + fx.dt; w.t[j] = a
        if (a > 0.75) o.scale.setScalar(0)
        else {
          const u = clamp(a / 0.72), q = smooth(clamp((u - 0.2) / 0.8)), abre = Math.sin(Math.min(1, u * 1.5) * Math.PI / 2)
          o.position.set((w.x[j]! + w.vx[j]! * abre) * (1 - q) + px(2.45, k) * q, 0.03 + Math.sin(u * Math.PI) * w.alto[j]!, (w.z[j]! - abre * 0.35) * (1 - q) - 0.55 * q)
          o.rotation.set(Math.sin(u * Math.PI) * 0.7, w.r[j]! + u * 2.2, Math.sin(u * 6 + j) * 0.5 * (1 - u)); const e = (0.62 - 0.17 * q) * (u > 0.96 ? 0 : 1); o.scale.set(PAPER_W * e, 0.006, PAPER_H * e); marca = a > 0 ? e : 0
        }
      }
      o.updateMatrix(); m.setMatrixAt(i, o.matrix)
      if (marca) { o.translateY(0.012); o.scale.set(0.85 * marca, 0.004, 0.34 * marca) } else o.scale.setScalar(0)
      o.updateMatrix(); s.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true; s.instanceMatrix.needsUpdate = true
  })
  return <>
    <instancedMesh ref={folhas} args={[G.hard, undefined, N]} frustumCulled={false} receiveShadow><meshStandardMaterial roughness={0.9} emissive="#b9a888" emissiveIntensity={0.35} /></instancedMesh>
    <instancedMesh ref={selos} args={[G.hard, undefined, N]} frustumCulled={false}><meshStandardMaterial color="#d8322a" roughness={0.6} /></instancedMesh>
  </>
}
