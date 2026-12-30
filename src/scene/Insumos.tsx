import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { on } from '../game/bus.ts'
import { duracaoRecarga, live, useGame } from '../game/engine.ts'
import { fx } from './fx.tsx'
import { BOARD, G, clamp, damp, lerp, px, smooth, useWide } from './kit.tsx'

const SECA = new THREE.Color('#5d5049'), MOLHADA = new THREE.Color('#e0281f')
/** Esponja da almofada: clareia e seca conforme a tinta acaba. */
export function Esponja() {
  const m = useRef<THREE.Mesh>(null), k = useRef(1), sq = useRef(0)
  useEffect(() => on('encosta', t => { if (t === 'tinta') sq.current = 1 }), [])
  useFrame(() => {
    const o = m.current; if (!o) return
    const s = useGame.getState(); k.current = damp(k.current, clamp(s.tinta / s.stats.inkMax), 9, fx.dt); sq.current = damp(sq.current, 0, 9, fx.dt)
    const mat = o.material as THREE.MeshStandardMaterial
    mat.color.lerpColors(SECA, MOLHADA, Math.pow(k.current, 0.6)); mat.roughness = lerp(1, 0.25, k.current); o.scale.y = 0.05 * (1 - sq.current * 0.7)
  })
  return <mesh ref={m} geometry={G.box} position={[0, 0.145, 0]} scale={[0.7, 0.05, 0.45]}><meshStandardMaterial color="#e0281f" /></mesh>
}

/** O maço que a mão puxa da pilha de pendentes e bate na prancheta. Coordenadas da mesa. */
export function Maco() {
  const g = useRef<THREE.Group>(null), k = useWide(), some = useRef(9)
  useEffect(() => on('recarregou', r => { if (r.tipo === 'papel' && !r.auto) some.current = 0 }), [])
  useFrame(() => {
    const o = g.current; if (!o) return
    some.current += fx.dt
    const pega = live.phase === 'pegando', p = pega ? clamp(live.t / duracaoRecarga('papel')) : 1
    o.visible = pega ? p > 0.2 : some.current < 0.22; if (!o.visible) return
    const u = smooth((p - 0.2) / 0.28), alto = Math.sin(u * Math.PI) * 0.55, bate = p > 0.45 ? Math.exp(-(p - 0.45) * 14) : 0
    o.position.set(lerp(px(4.1, k), 0, u), lerp(1.75, BOARD[1] + 0.02, u) + alto, lerp(-0.9, 0, u)); o.rotation.set(0.16 * u, lerp(0.15, 0, u), -Math.sin(u * Math.PI) * 0.35)
    const fim = pega ? 1 : 1 - some.current / 0.22; o.scale.set(1 + bate * 0.12, (1 - bate * 0.45) * fim, 1 + bate * 0.12)
  })
  return <group ref={g} visible={false}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} geometry={G.hard} position={[Math.sin(i * 12.9) * 0.05, 0.03 + i * 0.045, Math.cos(i * 7.7) * 0.04]} rotation={[0, Math.sin(i * 5.1) * 0.07, 0]} scale={[1.45, 0.04, 1.95]} castShadow><meshStandardMaterial color={['#fbf6e8', '#f0e6cd', '#fffdf5'][i % 3]!} roughness={0.9} /></mesh>)}</group>
}
