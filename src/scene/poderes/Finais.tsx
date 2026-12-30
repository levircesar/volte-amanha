import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { on } from '../../game/bus.ts'
import { fx } from '../fx.tsx'
import { clamp, smooth, backOut } from '../kit.tsx'
import { DISCO } from '../fila/multidao.ts'
import { Montador, caixa, capsula, cilindro, esfera } from '../fila/geo.ts'

const usaKit = <T extends Record<string, { dispose(): void }>>(f: () => T) => { const k = useMemo(f, []); useEffect(() => () => { for (const x of Object.values(k)) x.dispose() }, [k]); return k }
const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })

/** Baixe o Aplicativo: um celular gigante brota do chão. */
function Celular() {
  const g = useRef<THREE.Group>(null), t = useRef(9)
  const k = usaKit(() => { const m = new Montador().add(caixa(1.05, 1.9, 0.12, 0.08), '#2b2118', [0, 0.95, 0]).add(caixa(0.92, 1.62, 0.02), '#5bb0d8', [0, 0.97, 0.06]).add(caixa(0.92, 0.26, 0.022), '#24469c', [0, 1.65, 0.061]).add(cilindro(0.06, 0.06, 0.02), '#8f9aa3', [0, 0.09, 0.06], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 5; i++) m.add(esfera(0.055, 10, 8), i ? '#8fb8c6' : '#ffc93c', [-0.26 + i * 0.13, 1.33, 0.075], [0, 0, 0], [1, 1, 0.3]) // nota 1,2
    m.add(caixa(0.62, 0.2, 0.03, 0.01), '#5fae72', [0, 0.45, 0.075]).add(caixa(0.4, 0.05, 0.03), '#fffaf0', [0, 0.45, 0.085]).add(caixa(0.7, 0.08, 0.025), '#fffaf0', [0, 1.05, 0.07]).add(caixa(0.55, 0.08, 0.025), '#fffaf0', [-0.07, 0.88, 0.07]); return { geo: m.fim(), mat: mat() } })
  useEffect(() => on('poder', p => { if (p.id === 'digital') t.current = 0 }), [])
  useFrame(() => { const x = t.current += fx.dt, m = g.current; if (!m) return; m.visible = x < 2.1; if (!m.visible) return; const s = backOut(clamp(x / 0.35)), d = smooth((x - 1.7) / 0.4); m.position.y = -0.35 - d * 2.6; m.scale.set(1, Math.max(0.01, s), 1); m.rotation.z = x > 0.4 && x < 0.9 ? Math.sin(x * 60) * 0.05 : 0 })
  return <group ref={g} position={[-0.85, -1, -3.2]} rotation={[0, 0.35, 0]} visible={false}><mesh geometry={k.geo} material={k.mat} castShadow /></group>
}
/** Feriado Prolongado: sol, guarda-sol e bola de praia. */
function Praia() {
  const g = useRef<THREE.Group>(null), sol = useRef<THREE.Group>(null), bola = useRef<THREE.Mesh>(null), t = useRef(9)
  const k = usaKit(() => {
    const m = new Montador().add(cilindro(0.025, 0.025, 1.7, 8), '#fffaf0', [0, 0.85, 0], [0, 0, 0.12]); for (let i = 0; i < 8; i++) m.add(new THREE.ConeGeometry(0.95, 0.42, 3, 1, false, i / 8 * Math.PI * 2, Math.PI / 4), i % 2 ? '#fffaf0' : '#d8322a', [-0.1, 1.75, 0], [0, 0, 0.12])
    m.add(cilindro(1.3, 1.3, 0.04, 32), '#f0d08a', [0.1, 0.02, 0]).add(caixa(0.5, 0.06, 1.1, 0.02), '#5bb0d8', [0.55, 0.22, 0.1], [0.18, 0, 0])
    const b = new Montador(); for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.26, 5, 14, i / 6 * Math.PI * 2, Math.PI / 3), ['#d8322a', '#fffaf0', '#ffc93c', '#fffaf0', '#5bb0d8', '#fffaf0'][i]!)
    const s = new Montador().add(esfera(0.42, 24, 18), '#ffc93c'); for (let i = 0; i < 10; i++) s.add(capsula(0.045, 0.16, 8), '#ffb020', [Math.sin(i / 10 * 6.283) * 0.62, Math.cos(i / 10 * 6.283) * 0.62, 0], [0, 0, -i / 10 * 6.283])
    return { geo: m.fim(), b: b.fim(), s: s.fim(), mat: mat(), luz: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.4, 1.2), fog: false }) }
  })
  useEffect(() => on('poder', p => { if (p.id === 'feriado') t.current = 0 }), [])
  useFrame(() => {
    const x = t.current += fx.dt, m = g.current; if (!m || !sol.current || !bola.current) return
    m.visible = sol.current.visible = x < 2.6; if (!m.visible) return
    const e = Math.max(0.01, backOut(clamp(x / 0.4)) * (1 - smooth((x - 2.2) / 0.4))); m.scale.setScalar(e); sol.current.position.y = 0.4 + smooth(x / 0.5) * 1.1 - smooth((x - 2.1) / 0.5) * 1.4; sol.current.scale.setScalar(e); sol.current.rotation.z = x * 0.8
    bola.current.position.set(-1.6 + x * 1.6, 0.28 + Math.abs(Math.sin(x * 5)) * 0.9, 0.7); bola.current.rotation.z = -x * 5
  })
  return <><group ref={g} position={[0.75, -1, -3.3]} visible={false}><mesh geometry={k.geo} material={k.mat} castShadow /><mesh ref={bola} geometry={k.b} material={k.mat} castShadow /></group>
    <group ref={sol} position={[-0.9, 1.4, -5]} visible={false}><mesh geometry={k.s} material={k.luz} /></group></>
}
/** Buraco Negro Administrativo: engole o fundo da fila. */
function Buraco() {
  const g = useRef<THREE.Group>(null), aneis = useRef<THREE.Group>(null), t = useRef(9)
  useEffect(() => on('poder', p => { if (p.id === 'buraco') { t.current = 0; fx.trauma = Math.max(fx.trauma, 0.5) } }), [])
  useFrame(() => { const x = t.current += fx.dt, m = g.current; if (!m || !aneis.current) return; m.visible = x < 2.8; if (!m.visible) return; m.scale.setScalar(Math.max(0.001, 1.25 * backOut(clamp(x / 0.5)) * (1 - smooth((x - 2.35) / 0.4)))); aneis.current.rotation.z = x * 5 })
  return <group ref={g} position={[0.75, 0.95, -4.2]} visible={false}>
    <mesh><sphereGeometry args={[0.42, 28, 20]} /><meshBasicMaterial color="#000" fog={false} /></mesh>
    <group rotation={[-1.15, 0.15, 0]}><group ref={aneis}>{([[0.62, 0.07, [2.6, 1.1, 0.3]], [0.82, 0.05, [1.9, 0.5, 1]], [1.02, 0.03, [0.7, 0.6, 2]]] as const).map(([r, e, c], i) => <mesh key={i} scale={[1, 1 - i * 0.05, 0.4]}><torusGeometry args={[r, e, 8, 48]} /><meshBasicMaterial color={[c[0], c[1], c[2]]} fog={false} /></mesh>)}
      <mesh position={[0.72, 0, 0]}><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color={[2.6, 2.2, 1.4]} fog={false} /></mesh></group></group>
  </group>
}
export default function PoderesFinais() { return <><Celular /><Praia /><Buraco /></> }
