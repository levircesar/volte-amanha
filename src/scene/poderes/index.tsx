import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { on } from '../../game/bus.ts'
import { useGame } from '../../game/engine.ts'
import { fx } from '../fx.tsx'
import { G, backOut, clamp, lerp, smooth, useWide } from '../kit.tsx'
import { StampBody } from '../Stamp.tsx'
import { DISCO } from '../fila/multidao.ts'
import { bola, fundir, tubo } from '../eventos/util.ts'

const o = new THREE.Object3D(), N_CHUVA = 90, N_AVIAO = 18

// ---------- Curto-Circuito ----------
function geoRaio(semente: number) {
  const partes: THREE.BufferGeometry[] = [], v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), r = (i: number) => { const x = Math.sin(semente * 91.7 + i * 47.3) * 9173; return x - Math.floor(x) - 0.5 }
  const linha = (a: THREE.Vector3, b: THREE.Vector3, e: number) => { v.subVectors(b, a); const l = v.length(); q.setFromUnitVectors(up, v.normalize()); partes.push(new THREE.CylinderGeometry(e * 0.8, e, l * 1.06, 6).applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)) }
  let a = new THREE.Vector3(r(1) * 1.2, 3.4, 0)
  for (let i = 0; i < 9; i++) {
    const k = (i + 1) / 9, b = new THREE.Vector3(lerp(a.x, 0, k * 0.7) + r(i + 2) * 0.75 * (1 - k * 0.6), 3.4 * (1 - k), r(i + 20) * 0.3)
    linha(a, b, 0.05 - k * 0.018)
    if (i === 3 || i === 5) { const c = b.clone().add(new THREE.Vector3(r(i + 40) * 1.6, -0.55, 0)); linha(b, c, 0.02); linha(c, c.clone().add(new THREE.Vector3(r(i + 50) * 0.8, -0.4, 0)), 0.012) }
    a = b
  }
  const g = mergeGeometries(partes); partes.forEach(p => p.dispose()); return g
}
function Raio() {
  const g = useRef<THREE.Group>(null), bolt = useRef<THREE.Mesh>(null), aro = useRef<THREE.Mesh>(null), t = useRef(9), vez = useRef(0)
  const geos = useMemo(() => [1, 2, 3].map(geoRaio), [])
  useEffect(() => () => geos.forEach(x => x.dispose()), [geos])
  useEffect(() => on('poder', p => {
    if (p.id !== 'raio' || !g.current || !bolt.current) return
    t.current = 0; bolt.current.geometry = geos[vez.current++ % 3]!; g.current.position.set((Math.random() - 0.5) * 2.6, -0.95, -3.4 - Math.random() * 1.6)
  }), [geos])
  useFrame(() => {
    const x = t.current += fx.dt; if (!g.current || !bolt.current || !aro.current) return
    g.current.visible = x < 0.7; if (x >= 0.7) return
    ;(bolt.current.material as THREE.MeshBasicMaterial).opacity = clamp(1 - (x - 0.12) / 0.3) // um clarão só, sem piscar
    const k = clamp(x / 0.7); aro.current.scale.setScalar(0.2 + k * 1.9); (aro.current.material as THREE.MeshBasicMaterial).opacity = 1 - k
  })
  return <group ref={g} visible={false}>
    <mesh ref={bolt} geometry={geos[0]} frustumCulled={false}><meshBasicMaterial color={[1.6, 2.4, 3.6]} transparent depthWrite={false} fog={false} /></mesh>
    <mesh ref={aro} geometry={G.thin} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.9, 0]}><meshBasicMaterial color={[0.9, 1.7, 3]} transparent depthWrite={false} fog={false} /></mesh>
  </group>
}

// ---------- Carimbo do Céu ----------
function Gigante() {
  const g = useRef<THREE.Group>(null), aro = useRef<THREE.Mesh>(null), t = useRef(9), bateu = useRef(true)
  useEffect(() => on('poder', p => { if (p.id === 'gigante' || p.id === 'decreto') { t.current = 0; bateu.current = false } }), [])
  useFrame(() => {
    const x = t.current += fx.dt, m = g.current, a = aro.current; if (!m || !a) return
    m.visible = x < 1.25; a.visible = x > 0.2 && x < 0.95
    if (x < 1.25) {
      const cai = clamp(x / 0.2), sobe = smooth((x - 0.6) / 0.65), amassa = x > 0.2 && x < 0.6 ? Math.exp(-(x - 0.2) * 9) * Math.cos((x - 0.2) * 34) * 0.22 : 0
      m.position.y = -0.25 + (1 - cai * cai) * 4.2 + sobe * 4.2; m.scale.set(2.3 * (1 + amassa), 2.3 * (1 - amassa), 2.3 * (1 + amassa))
    }
    if (x >= 0.2 && !bateu.current) { bateu.current = true; fx.trauma = Math.max(fx.trauma, 0.85); fx.hopId++; fx.hopPow = 1 }
    if (a.visible) { const k = clamp((x - 0.2) / 0.75); a.scale.setScalar(1 + k * 3.4); (a.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9 }
  })
  return <>
    <group ref={g} position={[0.45, 9, -4.3]} visible={false}><StampBody /></group>
    <mesh ref={aro} geometry={G.thin} position={[0.45, -0.1, -4.3]} rotation={[Math.PI / 2, 0, 0]} visible={false}><meshBasicMaterial color={[2, 1.35, 0.5]} transparent depthWrite={false} /></mesh>
  </>
}

// ---------- Chuva de Coxinha ----------
function Chuva() {
  const m = useRef<THREE.InstancedMesh>(null), d = useMemo(() => new Float32Array(N_CHUVA * 5).fill(9), []), prox = useRef(0) // x, z, idade, giro, tamanho
  useEffect(() => {
    const chove = () => { for (let k = 0; k < (fx.reduced ? 12 : 34); k++) { const i = prox.current++ % N_CHUVA * 5; d[i] = (Math.random() - 0.5) * 4; d[i + 1] = -0.7 - Math.random() * 3; d[i + 2] = -Math.random() * 0.7; d[i + 3] = Math.random() * 9; d[i + 4] = 0.1 + Math.random() * 0.09 } }
    const fins = [on('poder', p => { if (p.id === 'chuva') chove() }), on('premio', () => { chove(); chove() })]
    return () => fins.forEach(f => f())
  }, [d])
  useFrame(() => {
    const im = m.current; if (!im) return
    let vivo = false
    for (let k = 0; k < N_CHUVA; k++) {
      const i = k * 5, a = d[i + 2]! + fx.dt; d[i + 2] = a
      const chao = d[i + 1]! > -0.85 ? 0.05 : -0.9, y = 2.3 - Math.max(0, a) ** 2 * 5.5, q = y < chao ? Math.abs(Math.sin((a - Math.sqrt((2.3 - chao) / 5.5)) * 9)) * 0.22 : 0
      const e = a <= 0 || a > 1.35 ? 0 : d[i + 4]! * clamp((1.35 - a) * 5); if (a < 1.4) vivo = true
      o.position.set(d[i]!, Math.max(y, chao) + q, d[i + 1]!); o.rotation.set(a * 5 + d[i + 3]!, a * 3, d[i + 3]!); o.scale.setScalar(e); o.updateMatrix(); im.setMatrixAt(k, o.matrix)
    }
    im.visible = vivo; im.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={m} args={[G.coxinha, undefined, N_CHUVA]} frustumCulled={false} visible={false}><meshStandardMaterial color="#e8952f" emissive="#c25f0c" emissiveIntensity={0.4} roughness={0.5} /></instancedMesh>
}

// ---------- Protocolo Aéreo ----------
function Avioes() {
  const m = useRef<THREE.InstancedMesh>(null), d = useMemo(() => new Float32Array(N_AVIAO * 4).fill(9), []), prox = useRef(0) // idade, desvio x, altura, giro
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry() // bico em +z
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.5, -0.32, 0.06, -0.4, -0.03, 0, -0.4, 0, 0, 0.5, 0.03, 0, -0.4, 0.32, 0.06, -0.4, 0, 0, 0.5, -0.03, 0, -0.4, 0, -0.16, -0.4, 0, 0, 0.5, 0, -0.16, -0.4, 0.03, 0, -0.4]), 3)); g.computeVertexNormals(); return g
  }, [])
  useEffect(() => () => geo.dispose(), [geo])
  useEffect(() => on('poder', p => { if (p.id === 'aviao') for (let k = 0; k < 3; k++) { const i = prox.current++ % N_AVIAO * 4; d[i] = -k * 0.09; d[i + 1] = (k - 1) * 1.7 + (Math.random() - 0.5) * 0.9; d[i + 2] = 0.75 + Math.random() * 0.5; d[i + 3] = Math.random() * 6 } }), [d])
  useFrame(() => {
    const im = m.current; if (!im) return
    let vivo = false
    const em = (i: number, a: number) => { const u = clamp(a / 1.5); o.position.set(0.1 + d[i + 1]! * smooth(u * 1.3) + Math.sin(u * 7 + d[i + 3]!) * 0.12, 0.12 + Math.sin(u * Math.PI * 0.8) * d[i + 2]!, -0.25 - u * u * 9 - u * 1.5) }
    for (let k = 0; k < N_AVIAO; k++) {
      const i = k * 4, a = d[i]! + fx.dt; d[i] = a; if (a < 1.6) vivo = true
      em(i, a + 0.03); const x = o.position.x, y = o.position.y, z = o.position.z; em(i, a); o.up.set(Math.sin(a * 5 + d[i + 3]!) * 0.5, 1, 0); o.lookAt(x, y, z)
      o.scale.setScalar(a <= 0 || a >= 1.5 ? 0 : 0.36 * Math.min(1, a * 8)); o.updateMatrix(); im.setMatrixAt(k, o.matrix)
    }
    o.up.set(0, 1, 0); im.visible = vivo; im.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={m} args={[geo, undefined, N_AVIAO]} frustumCulled={false} visible={false}><meshStandardMaterial color="#fffaf0" emissive="#fff0cf" emissiveIntensity={0.25} side={THREE.DoubleSide} /></instancedMesh>
}

// ---------- Carro da Pamonha ----------
function Pamonha() {
  const g = useRef<THREE.Group>(null), t = useRef(9)
  const kit = useMemo(() => {
    const cx = (w: number, h: number, d: number, c: string, p: [number, number, number]) => ({ g: new THREE.BoxGeometry(w, h, d) as THREE.BufferGeometry, c, p }), roda = (x: number, z: number) => ({ g: new THREE.CylinderGeometry(0.17, 0.17, 0.1, 16) as THREE.BufferGeometry, c: '#2b2118', p: [x, 0.17, z] as [number, number, number], r: [Math.PI / 2, 0, 0] as [number, number, number] })
    const milho = Array.from({ length: 24 }, (_, i) => bola(i % 2 ? '#ffc93c' : '#ffe07a', 0.055, [-0.42 + (i % 8) * 0.1, 1.36 + Math.sin((i % 8) / 7 * Math.PI) * 0.04, 0.12 - Math.floor(i / 8) * 0.12]))
    return { geo: fundir([cx(1.75, 0.34, 0.74, '#3f8fc4', [0, 0.38, 0]), cx(1.7, 0.1, 0.76, '#fff3dc', [0, 0.58, 0]), cx(1.25, 0.42, 0.68, '#fff3dc', [-0.18, 0.82, 0]), cx(0.34, 0.26, 0.7, '#5b7f92', [-0.5, 0.84, 0]), cx(0.34, 0.26, 0.7, '#5b7f92', [-0.08, 0.84, 0]), cx(0.03, 0.27, 0.56, '#5b7f92', [0.45, 0.84, 0]), roda(0.55, 0.36), roda(-0.55, 0.36), roda(0.55, -0.36), roda(-0.55, -0.36), bola('#ffe9a8', 0.08, [0.87, 0.42, 0.22]), bola('#ffe9a8', 0.08, [0.87, 0.42, -0.22]),
      tubo('#ffc93c', [-0.5, 1.32, 0], [0.35, 1.32, 0], 0.13), ...milho, tubo('#5fae72', [-0.62, 1.28, 0.1], [-0.2, 1.24, 0.17], 0.07), tubo('#5fae72', [-0.62, 1.28, -0.1], [-0.2, 1.24, -0.17], 0.07), { g: new THREE.ConeGeometry(0.15, 0.26, 16, 1), c: '#d8322a', p: [0.55, 1.18, 0], r: [0, 0, Math.PI / 2] }]), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }) }
  }, [])
  useEffect(() => () => { kit.geo.dispose(); kit.mat.dispose() }, [kit])
  useEffect(() => on('poder', p => { if (p.id === 'pamonha') t.current = 0 }), [])
  useFrame(() => {
    const x = t.current += fx.dt, m = g.current; if (!m) return
    m.visible = x < 1.9; if (!m.visible) return
    m.position.set(-5.2 + x * 5.6, -1 + Math.abs(Math.sin(x * 16)) * 0.035, -3.1); m.rotation.z = Math.sin(x * 16) * 0.025
  })
  return <group ref={g} visible={false}><mesh geometry={kit.geo} material={kit.mat} castShadow /></group>
}

// ---------- Abdução Administrativa ----------
function Disco() {
  const g = useRef<THREE.Group>(null), corpo = useRef<THREE.Mesh>(null), feixe = useRef<THREE.Mesh>(null), t = useRef(9)
  const kit = useMemo(() => ({
    geo: fundir([bola('#a9b8c6', 0.95, [0, 0, 0], [1, 0.2, 1]), bola('#7f91a3', 0.6, [0, -0.1, 0], [1, 0.22, 1]), bola('#8fe3d0', 0.42, [0, 0.14, 0], [1, 0.8, 1]), ...Array.from({ length: 10 }, (_, i) => bola(['#ffc93c', '#e2567a', '#5dff8a'][i % 3]!, 0.07, [Math.cos(i / 10 * 6.283) * 0.8, -0.06, Math.sin(i / 10 * 6.283) * 0.8]))]),
    mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.15 }), cone: new THREE.CylinderGeometry(0.4, 1.1, 2, 28, 1, true).translate(0, -1.1, 0),
  }), [])
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  useEffect(() => on('poder', p => { if (p.id === 'ovni') t.current = 0 }), [])
  useFrame(() => {
    const x = t.current += fx.dt, m = g.current; if (!m || !corpo.current || !feixe.current) return
    m.visible = x < 2.7; if (!m.visible) return
    const chega = smooth(x / 0.4), vai = smooth((x - 2.1) / 0.6)
    m.position.set(DISCO.x + (1 - chega) * -5 + vai * 6, 1.12 + (1 - chega) * 0.6 + vai * 0.9 + Math.sin(x * 5) * 0.04, DISCO.z); m.rotation.z = (1 - chega) * -0.35 - vai * 0.4
    corpo.current.rotation.y = x * 4
    const luz = smooth((x - 0.3) / 0.2) * (1 - smooth((x - 1.9) / 0.25)); feixe.current.scale.set(luz, 1, luz); (feixe.current.material as THREE.MeshBasicMaterial).opacity = luz * 0.3; feixe.current.visible = luz > 0.01
  })
  return <group ref={g} visible={false}>
    <mesh ref={corpo} geometry={kit.geo} material={kit.mat} />
    <mesh ref={feixe} geometry={kit.cone}><meshBasicMaterial color={[0.9, 1.9, 1.1]} transparent depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>
  </group>
}

// ---------- Caramelo Efetivado: mora na mesa ----------
const PELO = '#d18a45', CLARO = '#f3d3a0', ESC = '#8f5526', TINTA = '#2b2118'
function Mascote() {
  const tem = useGame(s => !!s.levels.caramelo), k = useWide(), g = useRef<THREE.Group>(null), rabo = useRef<THREE.Mesh>(null), cab = useRef<THREE.Mesh>(null), t = useRef(9), nasce = useRef(0)
  const kit = useMemo(() => ({
    corpo: fundir([bola(PELO, 0.1, [0, 0.1, -0.02], [1, 1.05, 1.1]), bola(CLARO, 0.075, [0, 0.15, 0.045], [0.9, 1.25, 0.7]), tubo(PELO, [0, 0.12, 0], [0, 0.22, 0.02], 0.07), ...[-1, 1].flatMap(l => [tubo(PELO, [l * 0.045, 0.14, 0.06], [l * 0.05, 0.03, 0.085], 0.026), bola(CLARO, 0.032, [l * 0.05, 0.02, 0.1], [1, 0.65, 1.3]), bola(PELO, 0.06, [l * 0.085, 0.055, 0], [0.8, 0.9, 1.3])]), tubo('#24469c', [-0.045, 0.235, 0.05], [0.045, 0.235, 0.05], 0.022), bola('#fffaf0', 0.03, [0, 0.19, 0.105], [1, 1.2, 0.2])]),
    cabeca: fundir([bola(PELO, 0.09, [0, 0.05, 0], [1.05, 0.95, 1]), bola(CLARO, 0.05, [0, 0.025, 0.08], [1, 0.75, 1]), bola(TINTA, 0.018, [0, 0.045, 0.128], [1.2, 0.8, 0.8]), bola('#e8607a', 0.018, [0.01, -0.012, 0.11], [0.9, 1.3, 0.4]), ...[-1, 1].flatMap(l => [bola(TINTA, 0.014, [l * 0.038, 0.072, 0.078]), bola('#ffffff', 0.005, [l * 0.036, 0.077, 0.091]), bola(ESC, 0.045, [l * 0.09, 0.045, -0.005], [0.45, 1.25, 0.8], [0, 0, l * 0.25])])]),
    rabo: fundir([tubo(PELO, [0, 0, 0], [0, 0.09, -0.06], 0.02), bola(CLARO, 0.024, [0, 0.1, -0.068])]),
    mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
  }), [])
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  useEffect(() => on('poder', p => { if (p.id === 'caramelo') t.current = 0 }), [])
  useFrame(() => {
    const m = g.current; if (!m) return
    t.current += fx.dt; nasce.current = tem && !useGame.getState().treeOpen ? Math.min(0.5, nasce.current + fx.dt) : tem ? nasce.current : 0
    const feliz = t.current < 0.8, x = 1.32 * 3; m.visible = nasce.current > 0
    m.position.set(-(1.6 + (x - 1.6) * lerp(0.3, 1, k)) / 3, feliz && !fx.reduced ? Math.abs(Math.sin(t.current / 0.8 * Math.PI * 2)) * 0.13 : 0, 0.36)
    m.scale.setScalar(Math.max(0.001, backOut(nasce.current / 0.5)) * 1.15)
    if (rabo.current) rabo.current.rotation.z = Math.sin(fx.t * (feliz ? 26 : 9)) * 0.6
    if (cab.current) cab.current.rotation.set(feliz ? -0.3 : 0.05, Math.sin(fx.t * 0.6) * 0.3, Math.sin(fx.t * 0.9) * 0.14)
  })
  return <group ref={g} rotation={[0, 0.75, 0]} visible={false}>
    <mesh geometry={kit.corpo} material={kit.mat} castShadow receiveShadow />
    <mesh ref={cab} geometry={kit.cabeca} material={kit.mat} position={[0, 0.27, 0.04]} castShadow />
    <mesh ref={rabo} geometry={kit.rabo} material={kit.mat} position={[0, 0.06, -0.11]} />
  </group>
}

export default function Poderes() { return <><Raio /><Gigante /><Chuva /><Avioes /><Pamonha /><Disco /><Mascote /></> }
