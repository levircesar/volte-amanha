import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { on } from '../game/bus.ts'
import { COOLDOWN_SECONDS, live, useGame } from '../game/engine.ts'
import type { Doc, Quality } from '../game/types.ts'
import { fx } from './fx.tsx'
import { G, PAPER_H, PAPER_W, STAMP_X, STAMP_Z, backOut, clamp, px, rnd, smooth, useWide } from './kit.tsx'
import { drawDoc, drawGlow, drawMark, makeTex, useTex } from './textures.ts'

const QS: Quality[] = ['falhou', 'ok', 'perfeito', 'torto']

/** Acima da folha mais alta do leque (Leva.tsx chega a 0,02): na mesma altura, os dois papéis piscam. */
const ALTURA = 0.036

/** Papel atual, em coordenadas da prancheta. */
export function Paper() {
  const k = useWide()
  const root = useRef<THREE.Group>(null), mark = useRef<THREE.Mesh>(null), gold = useRef<THREE.Group>(null), curse = useRef<THREE.Mesh>(null)
  const page = useTex(640, 870), glow = useTex(128, 128, drawGlow)
  const marks = useMemo(() => Object.fromEntries(QS.map(q => { const t = makeTex(512, 220); t.paint((c, w, h) => drawMark(c, w, h, q)); return [q, t] })) as Record<Quality, ReturnType<typeof makeTex>>, [])
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(PAPER_W, PAPER_H, 14, 16), p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) { // cantos levemente enrolados
      const x = p.getX(i) / (PAPER_W / 2), y = p.getY(i) / (PAPER_H / 2)
      p.setZ(i, 0.09 * Math.max(0, x * y - 0.45) + 0.08 * Math.max(0, -x * y - 0.5))
    }
    g.computeVertexNormals(); return g
  }, [])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: page.tex, side: THREE.DoubleSide, roughness: 0.85 }), [page])
  const markMat = useMemo(() => new THREE.MeshStandardMaterial({ map: marks.ok.tex, transparent: true, depthWrite: false, roughness: 0.5 }), [marks])
  const st = useRef({ enter: 1, rarity: 'comum' as Doc['rarity'], spin: 0 })

  useEffect(() => {
    const show = (d: Doc) => {
      page.paint((c, w, h) => drawDoc(c, w, h, d))
      st.current.rarity = d.rarity
      const au = d.rarity === 'dourado', am = d.rarity === 'amaldicoado'
      mat.metalness = au ? 0.45 : 0; mat.roughness = au ? 0.28 : 0.85
      mat.emissiveMap = am || au ? page.tex : null; mat.emissive.set(am ? '#b46bff' : au ? '#ffb52e' : '#000000')
      mat.needsUpdate = true
      if (gold.current) gold.current.visible = au
      if (curse.current) curse.current.visible = am
      if (mark.current) mark.current.visible = false
    }
    show(useGame.getState().doc)
    const offs = [
      on('newDoc', d => { show(d); st.current.enter = 0; st.current.spin = rnd(0.5, -0.5) }),
      on('impact', e => {
        const m = mark.current; if (!m) return
        markMat.map = marks[e.quality].tex
        m.rotation.z = e.quality === 'torto' ? (Math.random() < 0.5 ? -1 : 1) * rnd(0.6, 0.35) : e.quality === 'perfeito' ? 0.07 : rnd(0.14, -0.06)
        m.visible = true; st.current.enter = 1
      }),
    ]
    return () => offs.forEach(f => f())
  }, [page, mat, markMat, marks])
  useEffect(() => () => { geo.dispose(); mat.dispose(); markMat.dispose(); QS.forEach(q => marks[q].tex.dispose()) }, [geo, mat, markMat, marks])

  useFrame(() => {
    const g = root.current; if (!g) return
    const s = st.current
    s.enter = Math.min(1, s.enter + fx.dt / 0.36)
    g.visible = !live.semDoc // o maço acabou
    const p = live.phase === 'cooldown' ? clamp((live.t / COOLDOWN_SECONDS - 0.34) / 0.62) : 0
    if (p > 0) { // voa para a pilha de resolvidos
      const e = smooth(p), arc = Math.sin(p * Math.PI)
      g.position.set(px(2.45, k) * e, ALTURA + arc * 0.75, -0.55 * e)
      g.rotation.set(-arc * 0.5, -0.35 * e, -arc * 0.45)
      g.scale.setScalar(1 - 0.45 * e)
    } else { // chega do balcão, passando um pouco do ponto
      const q = 1 - backOut(s.enter), air = 1 - smooth(s.enter)
      g.position.set(s.spin * q * 0.7, ALTURA + air * 0.75, -2.5 * q)
      g.rotation.set(air * 0.35, s.spin * q * 1.6, 0)
      g.scale.setScalar(1 - 0.35 * air)
      if (s.rarity === 'amaldicoado' && !fx.reduced && s.enter >= 1 && live.phase !== 'cooldown') {
        g.position.x += Math.sin(fx.t * 47) * 0.006; g.position.z += Math.sin(fx.t * 39 + 1) * 0.006; g.rotation.y += Math.sin(fx.t * 31) * 0.007
      }
    }
    mat.emissiveIntensity = s.rarity === 'amaldicoado' ? 0.9 + Math.sin(fx.t * 2.4) * 0.3 : s.rarity === 'dourado' ? 0.3 + Math.sin(fx.t * 3) * 0.12 : 0
  })

  return <group ref={root}>
    <mesh ref={curse} geometry={G.plane} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} scale={[2.7, 3.2, 1]} visible={false}>
      <meshBasicMaterial map={glow.tex} color={[0.9, 0.25, 1.6]} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
    <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow />
    <mesh ref={mark} geometry={G.plane} material={markMat} rotation={[-Math.PI / 2, 0, 0]} position={[STAMP_X, 0.012, STAMP_Z]} scale={[1.02, 0.44, 1]} visible={false} renderOrder={3} />
    <group ref={gold} visible={false}><Sparkles count={36} scale={[1.8, 0.9, 2.2]} position={[0, 0.4, 0]} size={3} speed={0.9} color="#ffe28a" /></group>
  </group>
}
