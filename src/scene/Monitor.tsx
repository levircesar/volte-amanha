import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import type * as THREE from 'three'
import { on } from '../game/bus.ts'
import { actions, useGame } from '../game/engine.ts'
import { fx } from './fx.tsx'
import { G, M, Spring, lerp, useWide } from './kit.tsx'
import { drawLabel, drawMonitor, useTex } from './textures.ts'

const drawNote = drawLabel('senha: 1234', '#ffe45c', '#2b2118', 30)
const drawBrand = drawLabel('TREMTRON 98', '#cfc4a4', '#5c5440', 26)

export function Monitor() {
  const k = useWide()
  const down = useGame(s => s.event?.kind === 'sistema'), hits = useGame(s => s.event?.hits ?? 0), need = useGame(s => s.event?.need ?? 1)
  const screen = useTex(512, 384), note = useTex(128, 128, drawNote), brand = useTex(256, 40, drawBrand)
  const glass = useRef<THREE.MeshBasicMaterial>(null), root = useRef<THREE.Group>(null), hint = useRef<THREE.Mesh>(null)
  const [bump] = useState(() => new Spring(0, 260, 9))
  const [hover, setHover] = useState(false)
  useEffect(() => { screen.paint((c, w, h) => drawMonitor(c, w, h, down ? hits : null, need)) }, [screen, down, hits, need])
  useEffect(() => on('systemHit', () => { bump.v += 3.4 }), [bump])
  useEffect(() => {
    if (!hover || !down) return
    document.body.style.cursor = 'pointer'
    return () => { document.body.style.cursor = '' }
  }, [hover, down])
  useFrame(() => {
    // 1,3 pulsos por segundo: abaixo do limite de 3
    const p = down && !fx.reduced ? 0.5 + 0.5 * Math.sin(fx.t * Math.PI * 2 * 1.3) : 0.5
    glass.current?.color.setScalar(down ? 0.95 + p * 0.6 : 0.95)
    const b = bump.step(fx.dt)
    if (root.current) { root.current.rotation.z = b * 0.6; root.current.position.y = Math.abs(b) * 0.25 }
    if (hint.current) { hint.current.visible = down; hint.current.position.y = 1.95 + Math.sin(fx.t * 5) * 0.08 }
  })
  const hit = (e: ThreeEvent<PointerEvent>) => {
    if (useGame.getState().event?.kind !== 'sistema') return
    e.stopPropagation(); e.nativeEvent.stopPropagation() // não ergue o carimbo
    actions.hitEvent()
  }
  return <group position={[lerp(-1.3, -3.05, k), 0, lerp(-2.05, -1.25, k)]} rotation={[0, lerp(0.25, 0.5, k), 0]} scale={lerp(0.66, 1.08, k)}>
    <group ref={root}>
      <M g={G.cyl} c="#b9ad8b" p={[0, 0.05, -0.1]} s={[0.5, 0.1, 0.5]} />
      <M c="#d8cdae" p={[0, 0.8, 0]} s={[1.6, 1.36, 0.5]} cast />
      <M c="#c9bd9b" p={[0, 0.84, -0.5]} s={[1.2, 1.05, 0.8]} cast />
      <M c="#3a352b" p={[0, 0.88, 0.235]} s={[1.38, 1.06, 0.06]} />
      <mesh geometry={G.plane} position={[0, 0.88, 0.269]} scale={[1.26, 0.945, 1]}><meshBasicMaterial ref={glass} map={screen.tex} /></mesh>
      <mesh geometry={G.plane} position={[-0.4, 0.225, 0.256]} scale={[0.5, 0.08, 1]}><meshStandardMaterial map={brand.tex} /></mesh>
      <M g={G.sph} c={down ? '#ff3a2a' : '#45e07a'} p={[0.62, 0.225, 0.25]} s={0.03} />
      <M g={G.cyl} c="#a99d7c" p={[0.42, 0.225, 0.25]} r={[Math.PI / 2, 0, 0]} s={[0.05, 0.04, 0.05]} />
      <mesh geometry={G.plane} position={[0.7, 1.36, 0.275]} rotation={[0, 0, -0.13]} scale={0.27}><meshStandardMaterial map={note.tex} /></mesh>
      <mesh ref={hint} geometry={G.cone} position={[0, 1.95, 0.1]} rotation={[Math.PI, 0, 0]} scale={[0.16, 0.3, 0.16]} visible={false}><meshBasicMaterial color={[1.5, 0.95, 0.15]} /></mesh>
      {/* caixa de clique generosa; opacidade 0 e sem escrever profundidade */}
      <mesh geometry={G.hard} position={[0, 0.9, 0]} scale={[2, 1.9, 1.3]} onPointerDown={hit} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  </group>
}
