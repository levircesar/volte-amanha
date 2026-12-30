import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { on } from '../../game/bus.ts'
import { actions, useGame } from '../../game/engine.ts'
import { Alvo, Seta, meiaLargura } from './Alvo.tsx'
import { acordar, amortece, aquecer, bola, fundir, materialToon, menosMovimento, suave, tubo } from './util.ts'
import type { Peca } from './util.ts'

const Z = -0.62, CORES = ['#d8322a', '#2f7fb5', '#2f9c62'], RAMAIS = [0, 1, 2]
/** Segundos entre atender um e o próximo tocar: é o tempo da transferência. */
const TRANSFERE = 0.95

function criar() {
  const base = (c: string) => {
    const p: Peca[] = [
      { g: new CylinderGeometry(0.13, 0.2, 0.14, 4, 1).rotateY(Math.PI / 4), c, p: [0, 0.08, 0], s: [1.15, 1, 0.95] }, { g: new BoxGeometry(0.34, 0.03, 0.29), c: '#2b2118', p: [0, 0.015, 0] },
      { g: new CylinderGeometry(0.085, 0.085, 0.02, 24), c: '#fffaf0', p: [0, 0.12, 0.1], r: [0.95, 0, 0] }, { g: new CylinderGeometry(0.035, 0.035, 0.026, 18), c, p: [0, 0.125, 0.105], r: [0.95, 0, 0] },
      tubo(c, [-0.08, 0.14, -0.03], [-0.08, 0.19, -0.03], 0.02), tubo(c, [0.08, 0.14, -0.03], [0.08, 0.19, -0.03], 0.02),
    ]
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.push(bola('#2b2118', 0.012, [Math.cos(a) * 0.06, 0.128 + Math.sin(a) * 0.036, 0.108 - Math.sin(a) * 0.049])) }
    return fundir(p)
  }
  const fone = (c: string) => fundir([tubo(c, [-0.13, 0.045, 0], [0.13, 0.045, 0], 0.026), bola(c, 0.055, [-0.15, 0.02, 0], [1, 0.85, 1]), bola(c, 0.055, [0.15, 0.02, 0], [1, 0.85, 1])])
  return { b0: base(CORES[0]!), b1: base(CORES[1]!), b2: base(CORES[2]!), f0: fone(CORES[0]!), f1: fone(CORES[1]!), f2: fone(CORES[2]!), plastico: materialToon(0.35) }
}

/** Três ramais na mesa e só um toca. Atendeu, transferiram: toca outro. */
export default function Telefone() {
  const ativo = useGame(s => s.event?.kind === 'telefone'), kit = useMemo(criar, [])
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  const fora = useRef<Group>(null), aparelhos = useRef<(Group | null)[]>([]), fones = useRef<(Group | null)[]>([]), seta = useRef<Mesh>(null), quadros = useRef(0)
  const st = useRef({ modo: 'fora' as 'fora' | 'ativo' | 'sair', t: 0, r: 0, toca: 1, atendido: -1 })
  useEffect(() => {
    const fins = [
      on('eventHit', e => { if (e.kind !== 'telefone') return; const s = st.current; s.atendido = s.toca; s.toca = (s.toca + 1 + Math.floor(Math.random() * 2)) % 3; s.t = 0 }),
      on('eventEnd', e => { if (e.kind === 'telefone') { const s = st.current; s.modo = 'sair'; s.t = 0 } }),
    ]
    return () => fins.forEach(f => f())
  }, [])
  useFrame(({ camera, size }, delta) => {
    const g = fora.current; if (!g) return
    const s = st.current, dt = Math.min(delta, 0.05), tem = useGame.getState().event?.kind === 'telefone', calmo = menosMovimento()
    if (tem && s.modo !== 'ativo') { Object.assign(s, { modo: 'ativo', t: TRANSFERE - 0.6, r: 0, toca: Math.floor(Math.random() * 3), atendido: -1 }); acordar(g, quadros) }
    if (s.modo === 'fora') { aquecer(g, quadros); return }
    if (s.modo === 'ativo' && !tem) { s.modo = 'sair'; s.t = 0 }
    if (s.modo === 'sair' && s.t > 1.1) { s.modo = 'fora'; g.visible = false; return }
    s.t += dt; s.r += dt
    const meia = meiaLargura(camera, size.width, size.height, Z, 0.64, 0.24), centro = meia >= 0.64 ? 0.15 : 0, tocando = s.modo === 'ativo' && s.t > TRANSFERE
    // some descendo atrás do balcão, sem atravessar a mesa
    const sai = s.modo === 'sair' ? suave((s.t - 0.5) / 0.5) : 0
    for (let i = 0; i < 3; i++) {
      const a = aparelhos.current[i], f = fones.current[i]; if (!a || !f) continue
      const vibra = tocando && i === s.toca && (s.t - TRANSFERE) % 1.1 < 0.65, k = suave((s.r - i * 0.1) / 0.35) * (1 - sai), noAr = s.atendido === i && s.t < TRANSFERE
      a.position.set(centro + (i - 1) * meia, (1 - k) * 0.5 + (vibra && !calmo ? Math.abs(Math.sin(s.r * 38)) * 0.03 : 0), Z); a.scale.setScalar(Math.max(0.001, k) * (centro ? 1.35 : 1.05))
      a.rotation.set(0, (1 - i) * 0.25, vibra ? Math.sin(s.r * (calmo ? 12 : 44)) * 0.07 : 0)
      f.position.y = amortece(f.position.y, noAr ? 0.5 : 0.205, 14, dt); f.rotation.z = amortece(f.rotation.z, noAr ? 0.9 : 0, 12, dt); f.position.z = -0.03
    }
    if (seta.current) { seta.current.visible = tocando; seta.current.position.set(centro + (s.toca - 1) * meia, 0.62 + Math.sin(s.r * 7) * 0.04, Z) }
  })
  const atender = (i: number) => { const s = st.current; if (s.modo === 'ativo' && i === s.toca && s.t > TRANSFERE) actions.hitEvent() }
  const bases = [kit.b0, kit.b1, kit.b2], ganchos = [kit.f0, kit.f1, kit.f2]
  return <group ref={fora} visible={false}>
    {RAMAIS.map(i => <group key={i} ref={g => { aparelhos.current[i] = g }}>
      {ativo && <Alvo tam={[0.48, 0.5, 0.42]} p={[0, 0.18, 0]} acertar={() => atender(i)} />}
      <mesh geometry={bases[i]} material={kit.plastico} castShadow receiveShadow />
      <group ref={g => { fones.current[i] = g }} position={[0, 0.205, -0.03]}><mesh geometry={ganchos[i]} material={kit.plastico} castShadow /></group>
    </group>)}
    <Seta ref={seta} y={0.52} />
  </group>
}
