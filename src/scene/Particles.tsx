import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { on } from '../game/bus.ts'
import { useGame } from '../game/engine.ts'
import { fx } from './fx.tsx'
import { G, HIT, U, clamp, px, rnd, useWide } from './kit.tsx'

const N_BLOB = 170, N_COX = 90
/** Reserva fixa: nada é alocado por quadro. Unidades de mesa. */
class Pool {
  pos: Float32Array; vel: Float32Array; rot: Float32Array; age: Float32Array; life: Float32Array; size: Float32Array; kind: Uint8Array; next = 0; n: number
  constructor(n: number) {
    this.n = n; this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.rot = new Float32Array(n * 2)
    this.age = new Float32Array(n).fill(9); this.life = new Float32Array(n).fill(1); this.size = new Float32Array(n); this.kind = new Uint8Array(n)
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, kind = 0) {
    const i = this.next, j = i * 3; this.next = (i + 1) % this.n
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z; this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz
    this.rot[i * 2] = rnd(6); this.rot[i * 2 + 1] = rnd(9, -9); this.age[i] = 0; this.life[i] = life; this.size[i] = size; this.kind[i] = kind
    return i
  }
}
const INK = ['#d8322a', '#b3221c', '#ef4a3a'], INKC = INK.map(c => new THREE.Color(c)), CURSE = new THREE.Color('#9b4dff'), DUST = new THREE.Color('#e9d6ae'), GOLD = new THREE.Color('#ffcf4a'), IRIS = Array.from({ length: 12 }, (_, i) => new THREE.Color().setHSL(i / 12, 0.95, 0.55))

export function Particles() {
  const blobM = useRef<THREE.InstancedMesh>(null), coxM = useRef<THREE.InstancedMesh>(null)
  const w = useMemo(() => ({ blob: new Pool(N_BLOB), cox: new Pool(N_COX), o: new THREE.Object3D(), target: new THREE.Vector3() }), [])

  useLayoutEffect(() => {
    const m = blobM.current, c = coxM.current; if (!m || !c) return
    w.o.scale.setScalar(0); w.o.updateMatrix()
    for (let i = 0; i < N_BLOB; i++) { m.setMatrixAt(i, w.o.matrix); m.setColorAt(i, INKC[0]!) }
    for (let i = 0; i < N_COX; i++) c.setMatrixAt(i, w.o.matrix)
  }, [w])

  useEffect(() => on('impact', e => {
    const m = blobM.current; if (!m) return
    const big = e.crit || e.rarity === 'dourado' || e.rarity === 'amaldicoado', few = fx.reduced ? 0.4 : 1
    const power = e.quality === 'perfeito' ? 1.25 : 1
    const ink = Math.round((e.quality === 'falhou' ? 3 : e.quality === 'torto' ? 34 : 20 + Math.min(e.combo, 10)) * few)
    const iris = !!useGame.getState().levels.arcoiris, tom = Math.floor(fx.t * 5)
    for (let i = 0; i < ink; i++) {
      const a = rnd(Math.PI * 2), s = rnd(3.4, 1) * power
      const id = w.blob.add(HIT.x + Math.cos(a) * 0.45, HIT.y + 0.05, HIT.z + Math.sin(a) * 0.2, Math.cos(a) * s, rnd(3.6, 0.8) * power, Math.sin(a) * s, rnd(0.75, 0.4), rnd(0.065, 0.02))
      m.setColorAt(id, e.rarity === 'amaldicoado' ? CURSE : e.rarity === 'dourado' && i % 2 ? GOLD : iris ? IRIS[(i + tom) % 12]! : INKC[i % 3]!)
    }
    const dust = Math.round((big ? 26 : 16) * few)
    for (let i = 0; i < dust; i++) {
      const a = i / dust * Math.PI * 2 + rnd(0.3), s = rnd(3, 1.8)
      m.setColorAt(w.blob.add(HIT.x + Math.cos(a) * 0.55, HIT.y + 0.03, HIT.z + Math.sin(a) * 0.3, Math.cos(a) * s, rnd(0.6, 0.15), Math.sin(a) * s, rnd(0.6, 0.35), rnd(0.13, 0.06), 1), DUST)
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    if (e.gain <= 0) return
    const n = Math.min(60, Math.round((e.rarity === 'dourado' ? 46 : e.crit ? 34 : e.quality === 'perfeito' ? 10 : 4) + Math.min(e.combo, 10) * 0.8))
    for (let i = 0; i < n; i++) {
      const a = rnd(Math.PI * 2), s = rnd(big ? 3.2 : 2, 0.5)
      w.cox.add(HIT.x, HIT.y + 0.2, HIT.z, Math.cos(a) * s, rnd(big ? 6 : 4.4, 2.4), Math.sin(a) * s - 0.6, rnd(1.15, 0.8), rnd(big ? 0.27 : 0.2, 0.13))
    }
  }), [w])

  const k = useWide()
  useEffect(() => on('encosta', tipo => {
    const m = blobM.current; if (!m) return
    const n = fx.reduced ? 8 : 26, tinta = tipo === 'tinta', x = tinta ? px(-2.1, k) : 0, z = tinta ? 1.35 : 0
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rnd(0.4), s = tinta ? rnd(2.4, 0.8) : rnd(3.6, 2.2)
      const id = tinta ? w.blob.add(x + Math.cos(a) * 0.35, 0.2, z + Math.sin(a) * 0.2, Math.cos(a) * s, rnd(4.2, 1.6), Math.sin(a) * s, rnd(0.8, 0.45), rnd(0.09, 0.03))
        : w.blob.add(x + Math.cos(a) * 0.8, HIT.y, z + Math.sin(a) * 1.05, Math.cos(a) * s, rnd(0.6, 0.2), Math.sin(a) * s, rnd(0.6, 0.35), rnd(0.16, 0.07), 1)
      m.setColorAt(id, tinta ? (useGame.getState().levels.arcoiris ? IRIS[i % 12]! : INKC[i % 3]!) : DUST)
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }), [w, k])

  useFrame(({ camera }) => {
    const m = blobM.current, c = coxM.current, dt = fx.dt; if (!m || !c || !dt) return
    const { blob: b, cox: x, o, target } = w
    for (let i = 0; i < b.n; i++) {
      const life = b.life[i]!, age = b.age[i]!; if (age > life + 0.1) continue
      b.age[i] = age + dt
      const j = i * 3, dust = b.kind[i] === 1, u = clamp(age / life), drag = Math.exp(-(dust ? 5 : 0.8) * dt)
      b.vel[j]! *= drag; b.vel[j + 2]! *= drag; b.vel[j + 1] = b.vel[j + 1]! * drag - (dust ? 0 : 13) * dt
      b.pos[j]! += b.vel[j]! * dt; b.pos[j + 1]! += b.vel[j + 1]! * dt; b.pos[j + 2]! += b.vel[j + 2]! * dt
      if (!dust && b.pos[j + 1]! < 0.02) { b.pos[j + 1] = 0.02; b.vel[j] = b.vel[j + 1] = b.vel[j + 2] = 0 }
      const s = age >= life ? 0 : b.size[i]! * (dust ? Math.sin(Math.min(1, u * 1.2 + 0.12) * Math.PI) * 1.4 : 1 - u * u)
      o.position.set(b.pos[j]!, b.pos[j + 1]!, b.pos[j + 2]!); o.rotation.set(0, 0, 0)
      o.scale.set(s, dust ? s * 0.6 : s * (1 + Math.min(1, Math.abs(b.vel[j + 1]!) * 0.15)), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
    // coxinhas: explodem e depois são sugadas para o contador, no canto superior esquerdo
    target.set(-0.82, 0.86, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(1.5).add(camera.position).multiplyScalar(U)
    for (let i = 0; i < x.n; i++) {
      const life = x.life[i]!, age = x.age[i]!; if (age > life + 0.1) continue
      x.age[i] = age + dt
      const j = i * 3, u = clamp(age / life), pull = clamp((u - 0.35) / 0.65)
      x.vel[j + 1]! -= 11 * dt * (1 - pull)
      x.pos[j]! += x.vel[j]! * dt * (1 - pull); x.pos[j + 1]! += x.vel[j + 1]! * dt * (1 - pull); x.pos[j + 2]! += x.vel[j + 2]! * dt * (1 - pull)
      if (x.pos[j + 1]! < 0.15 && pull === 0) { x.pos[j + 1] = 0.15; x.vel[j + 1] = Math.abs(x.vel[j + 1]!) * 0.45 }
      const f = 1 - Math.exp(-pull * pull * 16 * dt)
      x.pos[j]! += (target.x - x.pos[j]!) * f; x.pos[j + 1]! += (target.y - x.pos[j + 1]!) * f; x.pos[j + 2]! += (target.z - x.pos[j + 2]!) * f
      const r = x.rot[i * 2]! + x.rot[i * 2 + 1]! * age
      o.position.set(x.pos[j]!, x.pos[j + 1]!, x.pos[j + 2]!); o.rotation.set(r, r * 0.7, r * 0.4)
      o.scale.setScalar(age >= life ? 0 : x.size[i]! * Math.min(1, age * 14) * (1 - pull * 0.65)); o.updateMatrix(); c.setMatrixAt(i, o.matrix)
    }
    c.instanceMatrix.needsUpdate = true
  })
  return <>
    <instancedMesh ref={blobM} args={[G.low, undefined, N_BLOB]} frustumCulled={false}><meshStandardMaterial roughness={0.45} /></instancedMesh>
    <instancedMesh ref={coxM} args={[G.coxinha, undefined, N_COX]} frustumCulled={false}><meshStandardMaterial color="#e8952f" emissive="#c25f0c" emissiveIntensity={0.45} roughness={0.5} /></instancedMesh>
  </>
}
