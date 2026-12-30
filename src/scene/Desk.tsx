import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../game/engine.ts'
import { Esponja, Maco } from './Insumos.tsx'
import { fx } from './fx.tsx'
import { BOARD, G, M, PAD_L, PAD_W, TILT, damp, px, rnd, useWide } from './kit.tsx'
import type { V3 } from './kit.tsx'
import { drawGlow, drawLabel, drawWood, useTex } from './textures.ts'

/** Objeto solto na mesa: pula a cada carimbada, quica e balança. */
function Hop({ p, r = 0, w = 1, children }: { p: V3; r?: number; w?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), st = useRef({ y: 0, v: 0, id: fx.hopId, a: 0, tilt: 0 })
  useFrame(() => {
    const o = g.current, s = st.current, dt = fx.dt; if (!o || !dt) return
    if (s.id !== fx.hopId) { s.id = fx.hopId; s.v = fx.hopPow * 2.7 * w * rnd(1.15, 0.8) * (fx.reduced ? 0.35 : 1); s.a = rnd(1, -1) * fx.hopPow * 0.3 * w }
    if (s.y > 0 || s.v > 0) {
      s.v -= 13 * dt; s.y += s.v * dt
      if (s.y <= 0) { s.y = 0; s.v = s.v < -0.7 ? -s.v * 0.32 : 0; s.a *= -0.5 }
    }
    s.tilt = damp(s.tilt, s.y > 0 ? s.a : 0, 16, dt)
    o.position.y = p[1] + s.y; o.rotation.z = s.tilt
  })
  return <group ref={g} position={p} rotation={[0, r, 0]}>{children}</group>
}

function Steam() {
  const refs = useRef<(THREE.Mesh | null)[]>([]), t = useTex(64, 64, drawGlow)
  useFrame(({ camera }) => {
    for (let i = 0; i < 3; i++) {
      const m = refs.current[i]; if (!m) continue
      const u = (fx.t * 0.35 + i / 3) % 1
      m.position.set(Math.sin(u * 6 + i) * 0.05, 0.42 + u * 0.7, 0); m.scale.setScalar(0.16 + u * 0.28); m.quaternion.copy(camera.quaternion)
      ;(m.material as THREE.MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * 0.22
    }
  })
  return <>{[0, 1, 2].map(i => <mesh key={i} ref={e => { refs.current[i] = e }} geometry={G.plane}><meshBasicMaterial map={t.tex} transparent depthWrite={false} opacity={0} /></mesh>)}</>
}

/** Pilha de papéis tortos; a altura acompanha n. */
function Stack({ n, max, lean = 0 }: { n: number; max: number; lean?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useEffect(() => {
    const m = ref.current; if (!m) return
    const o = new THREE.Object3D(), c = new THREE.Color(), tones = ['#fbf6e8', '#f0e6cd', '#fffdf5', '#f7dfd2', '#e4ecf7']
    for (let i = 0; i < max; i++) {
      const j = Math.sin(i * 12.9) * 0.5
      o.position.set(j * 0.07 + Math.sin(i * 0.23) * lean, 0.015 + i * 0.026, Math.cos(i * 7.7) * 0.03); o.rotation.y = j * 0.22; o.scale.set(0.82, 0.02, 1.1); o.updateMatrix()
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(tones[i % 5]!))
    }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [max, lean])
  useEffect(() => { if (ref.current) ref.current.count = n }, [n])
  return <instancedMesh ref={ref} args={[G.hard, undefined, max]} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial roughness={0.9} /></instancedMesh>
}
function DonePile() {
  const n = useGame(s => s.stamps ? 2 + (s.stamps % 45) : 0)
  return <Stack n={n} max={48} lean={0.04} />
}

const drawPlate = drawLabel('GUICHÊ ÚNICO • VOLTE AMANHÃ', '#24469c', '#fff6dc', 34)
const drawMug = drawLabel('CAFÉ', '#d8322a', '#fff6dc', 44)
const drawTray = drawLabel('RESOLVIDOS (?)', '#fff6dc', '#2b2118', 30)
const drawPend = drawLabel('PENDENTES DESDE 1987', '#ffc93c', '#2b2118', 28)

export function Desk() {
  const k = useWide(), [seed] = useState(() => [0, 1, 2, 3, 4].map(() => rnd(0.2, -0.2)))
  const wood = useTex(1024, 512, drawWood), plate = useTex(512, 72, drawPlate), mug = useTex(256, 80, drawMug), tray = useTex(256, 48, drawTray), pend = useTex(384, 48, drawPend)
  const wedge = useMemo(() => {
    const L = PAD_L * Math.cos(TILT), s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(L, 0), new THREE.Vector2(L, PAD_L * Math.sin(TILT))])
    const g = new THREE.ExtrudeGeometry(s, { depth: PAD_W, bevelEnabled: false })
    g.rotateY(Math.PI / 2); g.translate(-PAD_W / 2, -0.02, L / 2); return g
  }, [])
  useEffect(() => () => wedge.dispose(), [wedge])
  return <group>
    {/* tampo: x ±4.8, z -2.7..2.1 (±1.6 m, -0.9..0.7 m) */}
    <mesh geometry={G.hard} position={[0, -0.12, -0.3]} scale={[9.6, 0.24, 4.8]} castShadow receiveShadow><meshStandardMaterial map={wood.tex} roughness={0.5} /></mesh>
    <M c="#7d4824" p={[0, -0.13, -2.68]} s={[9.7, 0.34, 0.16]} rough={0.45} cast />
    <M c="#7d4824" p={[0, -0.13, 2.08]} s={[9.7, 0.3, 0.14]} rough={0.45} />
    <M g={G.hard} c="#7fa893" p={[0, -1.6, -2.5]} s={[9.3, 2.8, 0.12]} />
    {[-4.6, 4.6].map(x => <M key={x} g={G.hard} c="#6b9180" p={[x, -1.6, -0.3]} s={[0.14, 2.8, 4.4]} />)}
    {/* prancheta inclinada */}
    <mesh geometry={wedge} castShadow receiveShadow><meshStandardMaterial color="#6d3c1a" roughness={0.6} /></mesh>
    <group position={BOARD} rotation={[TILT, 0, 0]}>
      <M g={G.hard} c="#2f5d4c" p={[0, -0.004, 0]} s={[PAD_W - 0.1, 0.012, PAD_L - 0.1]} rough={0.9} />
      {[-1, 1].map(i => [-1, 1].map(j => <M key={`${i}${j}`} g={G.cyl} c="#e8b53a" p={[i * 1.42, 0.01, j * 1.4]} s={[0.05, 0.02, 0.05]} rough={0.3} metal={0.6} />))}
    </group>

    {/* almofada de carimbo */}
    <Hop p={[px(-2.1, k), 0, 1.35]} r={0.25} w={0.8}>
      <M c="#33363d" p={[0, 0.07, 0]} s={[0.85, 0.14, 0.6]} rough={0.4} cast /><Esponja />
      <M c="#33363d" p={[0, 0.3, -0.4]} r={[-1.15, 0, 0]} s={[0.85, 0.05, 0.6]} rough={0.4} cast />
    </Hop>
    {/* garrafa térmica e copo americano */}
    <Hop p={[px(3.15, k), 0, -1.55]} r={-0.3} w={0.7}>
      <M g={G.cyl} c="#d8322a" p={[0, 0.55, 0]} s={[0.3, 1.1, 0.3]} rough={0.35} cast />
      <M g={G.cyl} c="#f3e6c8" p={[0, 0.16, 0]} s={[0.306, 0.08, 0.306]} /><M g={G.cyl} c="#2b2118" p={[0, 1.2, 0]} s={[0.24, 0.24, 0.24]} rough={0.35} cast />
      <M g={G.cyl} c="#2b2118" p={[0, 1.08, 0]} s={[0.31, 0.06, 0.31]} /><M g={G.tor} c="#2b2118" p={[0.34, 0.62, 0]} s={[0.18, 0.28, 0.24]} cast />
      <mesh geometry={G.plane} position={[0, 0.62, 0.309]} scale={[0.42, 0.14, 1]}><meshStandardMaterial map={mug.tex} /></mesh>
    </Hop>
    <Hop p={[px(2.4, k), 0, -1.65]} w={1.2}>
      <mesh geometry={G.glass} castShadow><meshStandardMaterial color="#eaf6f4" transparent opacity={0.38} roughness={0.08} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <M g={G.cyl} c="#2a1207" p={[0, 0.16, 0]} s={[0.132, 0.26, 0.132]} rough={0.15} /><Steam />
    </Hop>
    {/* pilha de resolvidos: destino do papel */}
    <Hop p={[px(2.45, k), 0, -0.55]} r={-0.35} w={0.4}>
      <M c="#8f9aa3" p={[0, 0.03, 0]} s={[1, 0.06, 1.28]} rough={0.4} metal={0.3} cast /><M c="#8f9aa3" p={[0, 0.12, 0.62]} s={[1, 0.2, 0.05]} rough={0.4} metal={0.3} />
      <mesh geometry={G.plane} position={[0, 0.12, 0.648]} scale={[0.8, 0.15, 1]}><meshStandardMaterial map={tray.tex} /></mesh>
      <group position={[0, 0.06, 0]}><DonePile /></group>
    </Hop>
    {/* pendentes: a pilha eterna */}
    <Hop p={[px(4.1, k), 0, -0.9]} r={0.15} w={0.5}><Stack n={64} max={64} lean={0.09} />
      <mesh geometry={G.plane} position={[0, 0.3, 0.63]} rotation={[0, 0, -0.06]} scale={[0.95, 0.13, 1]}><meshStandardMaterial map={pend.tex} side={THREE.DoubleSide} /></mesh>
    </Hop>
    <Maco />
    {/* porta-canetas */}
    <Hop p={[px(-1.95, k), 0, -1.75]} w={0.9}>
      <M g={G.cyl} c="#ffc93c" p={[0, 0.2, 0]} s={[0.19, 0.4, 0.19]} cast />
      {['#24469c', '#d8322a', '#2b2118', '#24469c', '#3e8f5a'].map((c, i) => <M key={i} g={G.cyl} c={c} p={[Math.sin(i * 1.3) * 0.09, 0.5, Math.cos(i * 1.3) * 0.09]} r={[seed[i]!, 0, -Math.sin(i * 1.3) * 0.22]} s={[0.028, 0.52, 0.028]} rough={0.4} cast />)}
    </Hop>
    {/* plaquinha */}
    <Hop p={[px(3.0, k), 0, -2.35]} r={-0.2} w={0.8}>
      <M c="#7a431e" p={[0, 0.16, -0.05]} s={[1.75, 0.32, 0.1]} cast /><mesh geometry={G.plane} position={[0, 0.17, 0.004]} scale={[1.65, 0.24, 1]}><meshStandardMaterial map={plate.tex} roughness={0.4} /></mesh>
    </Hop>
    {/* espada-de-são-jorge contra mau-olhado */}
    <Hop p={[px(4.2, k), 0, -2.0]} w={0.6}>
      <M g={G.cyl} c="#c4643a" p={[0, 0.2, 0]} s={[0.27, 0.4, 0.27]} cast /><M g={G.cyl} c="#d97a4c" p={[0, 0.39, 0]} s={[0.31, 0.08, 0.31]} /><M g={G.cyl} c="#3a2415" p={[0, 0.432, 0]} s={[0.26, 0.01, 0.26]} />
      {[0, 1, 2, 3, 4, 5].map(i => <M key={i} g={G.cone} c={i % 2 ? '#3f7d48' : '#6fa84f'} p={[Math.sin(i * 1.05) * 0.12, 0.85 + (i % 3) * 0.1, Math.cos(i * 1.05) * 0.12]} r={[Math.cos(i * 1.05) * 0.14, i, -Math.sin(i * 1.05) * 0.14]} s={[0.085, 0.95 + (i % 3) * 0.2, 0.03]} cast />)}
    </Hop>
    {/* coxinha de verdade no guardanapo, clipes e elástico */}
    <Hop p={[px(-3.0, k), 0, 0.3]} r={0.5} w={1.3}>
      <M g={G.cyl} c="#fffaf0" p={[0, 0.02, 0]} s={[0.36, 0.03, 0.36]} rough={0.35} /><M g={G.coxinha} c="#d98a2b" p={[0, 0.25, 0]} s={0.42} rough={0.6} cast />
    </Hop>
    {[[-2.55, 1.0, 0.4], [-2.85, 1.2, 1.3], [2.2, 1.5, 2.2]].map(([x, z, r], i) => <Hop key={i} p={[px(x!, k), 0.012, z!]} r={r!} w={1.7}><M g={G.thin} c="#9fb2c4" r={[Math.PI / 2, 0, 0]} s={[0.05, 0.11, 0.12]} rough={0.25} metal={0.7} /></Hop>)}
    <Hop p={[px(-3.7, k), 0.015, 1.0]} w={1.5}><M g={G.thin} c="#c8452f" r={[Math.PI / 2, 0, 0]} s={[0.17, 0.13, 0.15]} /></Hop>
  </group>
}
