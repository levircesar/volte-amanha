import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { on } from '../game/bus.ts'
import { COOLDOWN_SECONDS, SLAM_SECONDS, duracaoRecarga, live, useGame } from '../game/engine.ts'
import { Fogo } from './poderes/Fogo.tsx'
import { ladoAtual } from './olhar.ts'
import { fx } from './fx.tsx'
import { G, M, STAMP_X, STAMP_Z, Spring, clamp, damp, mat, px, useWide } from './kit.tsx'

export function StampBody() {
  const duplo = useGame(s => !!s.levels.duplo), ouro = useGame(s => !!s.levels.ouro)
  const base = ouro ? '#ffc93c' : '#d9954f', metal = ouro ? 0.6 : 0
  return <>
    {duplo && <><M g={G.hard} c="#b3221c" p={[0, 0.025, -0.56]} s={[0.92, 0.05, 0.38]} rough={0.5} /><M c={base} metal={metal} p={[0, 0.14, -0.56]} s={[0.98, 0.2, 0.46]} rough={0.45} cast /><M c="#7a431e" p={[0, 0.2, -0.28]} s={[0.3, 0.08, 0.3]} /></>}
    <M g={G.hard} c="#b3221c" p={[0, 0.025, 0]} s={[0.92, 0.05, 0.38]} rough={0.5} />
    <M c={base} metal={metal} p={[0, 0.14, 0]} s={[0.98, 0.2, 0.46]} rough={0.45} cast />
    <M c="#7a431e" p={[0, 0.245, 0]} s={[0.8, 0.05, 0.36]} rough={0.5} />
    <M g={G.cyl} c="#e8b53a" p={[0, 0.285, 0]} s={[0.17, 0.05, 0.17]} rough={0.3} metal={0.6} />
    <M g={G.handle} c="#8d4a22" p={[0, 0.3, 0]} s={[1.1, 0.78, 1.1]} rough={0.32} cast />
  </>
}
const SKIN = '#c98d5c', NAIL = '#eab892'
function Arm() {
  return <group position={[0, 0.72, 0]}>
    <M g={G.sph} c={SKIN} p={[0.12, 0.02, 0.06]} s={[0.22, 0.24, 0.23]} cast />
    {[0, 1, 2, 3].map(i => <group key={i} position={[-0.06, 0.17 - i * 0.105, 0.16]} rotation={[0, 0.25, Math.PI / 2]}>
      <M g={G.cap} c={SKIN} s={[0.115, 0.15 - i * 0.008, 0.125]} cast />
      <M g={G.sph} c={NAIL} p={[0.01, 0.12, 0.045]} s={[0.032, 0.03, 0.02]} rough={0.4} />
    </group>)}
    <M g={G.cap} c={SKIN} p={[0.03, 0.27, 0.05]} r={[0.2, 0, 1.15]} s={[0.13, 0.15, 0.13]} />
    {/* antebraço saindo para baixo e à direita da tela */}
    <group position={[0.2, 0, 0.12]} rotation={[0, -0.72, 0]}>
      <M g={G.cap} c={SKIN} p={[0.62, -0.02, 0]} r={[0, 0, Math.PI / 2 - 0.03]} s={[0.3, 0.62, 0.3]} cast />
      <M g={G.cyl} c="#3b3b44" p={[0.42, 0, 0]} r={[0, 0, Math.PI / 2]} s={[0.158, 0.1, 0.158]} rough={0.4} />
      <M g={G.cyl} c="#ffe9a8" p={[0.42, 0.155, 0]} s={[0.09, 0.03, 0.09]} rough={0.25} metal={0.5} />
      <M g={G.tor} c="#f7f3ea" p={[1.02, 0, 0]} r={[0, Math.PI / 2, 0]} s={[0.21, 0.21, 0.5]} cast />
      <M g={G.tor} c="#dfe7ee" p={[1.12, 0, 0]} r={[0, Math.PI / 2, 0]} s={[0.225, 0.225, 0.5]} />
      <M g={G.cyl} c="#eef2f4" p={[2.3, 0.02, 0]} r={[0, 0, Math.PI / 2]} s={[0.25, 2.4, 0.25]} cast />
    </group>
  </group>
}

const REST = { x: 1.3, y: 0.12, z: 0.62 }
/** As mãos do jogador: a direita sempre; a esquerda chega com Duas Mãos, Um Salário, e as duas se revezam. */
export function Maos() {
  const duas = useGame(s => !!s.levels.duasmaos)
  return <><Stamp lado={1} />{duas && <Stamp lado={-1} />}</>
}
/** De quem é a próxima carimbada. */
const vezDe = (lado: 1 | -1, feitas = useGame.getState().stamps) => !useGame.getState().levels.duasmaos || (feitas % 2 === 0) === (lado > 0)
function Stamp({ lado }: { lado: 1 | -1 }) {
  const root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null)
  const st = useRef<{ x: number; y: number; z: number; from: number; rz: number; sq: Spring } | null>(null)
  const k = useWide()
  st.current ??= { ...REST, x: REST.x * lado * (lado < 0 ? 3 : 1), from: 1, rz: 0, sq: new Spring(1, 420, 15) }
  useEffect(() => on('impact', () => { if (!vezDe(lado, useGame.getState().stamps - 1)) return; const s = st.current!; s.x = STAMP_X; s.z = STAMP_Z; s.y = 0; s.sq.x = 0.62; s.sq.v = 0 }), [])
  useEffect(() => on('nudge', () => { st.current!.sq.v += 2.2 }), [])
  useFrame(() => {
    const g = root.current, b = body.current, s = st.current!, dt = fx.dt; if (!g || !b) return
    g.visible = ladoAtual() * lado < 1 // à direita, o braço ficaria na frente da equipe
    let shake = 0
    const duas = !!useGame.getState().levels.duasmaos
    // com duas mãos: a esquerda molha (a almofada é do lado dela), a direita busca papel
    const minha = !duas || (live.phase === 'molhando' ? lado < 0 : live.phase === 'pegando' ? lado > 0 : vezDe(lado))
    const evento = useGame.getState().event?.kind, livre = !live.held && (evento === 'furafila' || evento === 'ventania' || evento === 'telefone')
    if (livre && live.phase === 'charging') { // evento de clicar: larga o carimbo de lado, para não tapar o alvo
      s.sq.target = 1; s.x = damp(s.x, REST.x * lado * 1.25, 9, dt); s.z = damp(s.z, 1.25, 9, dt); s.y = damp(s.y, 0.3, 9, dt); s.rz = damp(s.rz, -0.12 * lado, 9, dt); s.from = s.y
    } else if (!minha) { // acabou de bater ou espera a vez: sai para o lado, já erguida
      s.sq.target = 1; s.x = damp(s.x, REST.x * lado * 1.12, 15, dt); s.z = damp(s.z, REST.z, 15, dt)
      s.y = damp(s.y, 0.62, 17, dt); s.rz = damp(s.rz, -0.16 * lado, 12, dt); s.from = s.y
    } else if (duas && live.phase === 'cooldown') { // a outra ainda está saindo e esta já vem
      s.sq.target = 1; s.x = damp(s.x, STAMP_X + 0.5 * lado, 12, dt); s.z = damp(s.z, STAMP_Z, 12, dt); s.y = damp(s.y, 0.95, 14, dt); s.rz = damp(s.rz, -0.1 * lado, 10, dt); s.from = s.y
    } else if (live.phase === 'charging') {
      const c = live.charge
      s.x = damp(s.x, STAMP_X, 13, dt); s.z = damp(s.z, STAMP_Z, 13, dt)
      s.y = damp(s.y, 0.28 + c * 0.95, 22, dt); s.rz = damp(s.rz, -0.1 * c * lado, 10, dt)
      s.from = s.y; s.sq.target = 1 + c * 0.04
      shake = clamp((c - 1) / 0.35) * (fx.reduced ? 0.3 : 1)
    } else if (live.phase === 'slamming') {
      const p = clamp(live.t / SLAM_SECONDS)
      s.x = damp(s.x, STAMP_X, 40, dt); s.z = damp(s.z, STAMP_Z, 40, dt)
      s.y = s.from * (1 - p * p); s.rz = 0; s.sq.target = 1.22
    } else if (live.phase === 'molhando') { // vai até a almofada, aperta e volta pingando
      const p = clamp(live.t / duracaoRecarga('tinta')), ida = clamp(p / 0.42), volta = clamp((p - 0.68) / 0.32), rap = 26 + 18 * p
      const alvo = p < 0.68 ? px(-2.1, k) : STAMP_X
      s.x = damp(s.x, alvo, rap, dt); s.z = damp(s.z, p < 0.68 ? 1.32 : STAMP_Z, rap, dt)
      s.y = damp(s.y, p < 0.3 ? 1 : p < 0.45 ? 0.2 : p < 0.68 ? 0.2 + Math.abs(Math.sin((p - 0.45) * 27)) * 0.12 : 0.5 + volta * 0.7, 34, dt)
      s.rz = damp(s.rz, p < 0.68 ? 0.22 * ida * (1 - ida) * 4 : -0.1, 18, dt); s.sq.target = p > 0.42 && p < 0.6 ? 0.8 : 1
    } else if (live.phase === 'pegando') { // busca o maço na pilha e bate na mesa
      const p = clamp(live.t / duracaoRecarga('papel')), la = p < 0.24
      s.x = damp(s.x, la ? px(3.7, k) : p < 0.7 ? 0.5 : STAMP_X, 24, dt); s.z = damp(s.z, la ? -0.7 : STAMP_Z, 24, dt)
      s.y = damp(s.y, la ? 1.9 : p < 0.45 ? 1.1 : p < 0.6 ? 0.45 : 1.1, 26, dt); s.rz = damp(s.rz, la ? -0.35 : 0, 18, dt); s.sq.target = 1
    } else {
      const p = live.phase === 'cooldown' ? live.t / COOLDOWN_SECONDS : 1
      s.sq.target = 1
      if (p > 0.1) s.y = damp(s.y, p < 0.45 ? 0.55 : REST.y, 13, dt)
      if (p > 0.2) { s.x = damp(s.x, REST.x * lado, 9, dt); s.z = damp(s.z, REST.z, 9, dt); s.rz = damp(s.rz, -0.12 * lado, 9, dt) }
    }
    const idle = live.phase === 'ready' || live.phase === 'esperando' ? Math.sin(fx.t * 1.8) * 0.02 : 0
    g.position.set(s.x + Math.sin(fx.t * 88) * 0.022 * shake, s.y + 0.03 + idle + Math.sin(fx.t * 101) * 0.018 * shake, s.z + Math.sin(fx.t * 73) * 0.018 * shake)
    g.rotation.z = s.rz + Math.sin(fx.t * 67) * 0.045 * shake
    const q = s.sq.step(dt), w = 1 / Math.sqrt(Math.max(0.4, q)), big = useGame.getState().levels.carimbaco ? 1.22 : 1; b.scale.set(w * big, q * big, w * big)
  })
  return <group ref={root}><group ref={body}><StampBody /><Fogo /><group scale={[lado, 1, 1]}><Arm /></group></group></group>
}

// ---------- Ricochete: carimbos fantasmas nos papéis vizinhos ----------
const SPOTS: [number, number, number][] = [[2.05, 0.75, -0.12], [-2.05, 1.0, 0.14], [3.1, 0.5, 0.1], [-2.2, -0.15, -0.2], [4.05, 0.7, 0.2], [-3.2, 0.6, -0.08]]
const ghost = <meshBasicMaterial color={[1.1, 0.75, 0.25]} transparent opacity={0.55} depthWrite={false} />
export function Ghosts() {
  const k = useWide(), n = useGame(s => Math.min(SPOTS.length, Math.floor(s.stats.ricochet)))
  const stamps = useRef<(THREE.Group | null)[]>([]), marks = useRef<(THREE.Mesh | null)[]>([])
  const st = useRef({ t: 9, n: 0 })
  useEffect(() => on('impact', e => { if (e.ricochet > 0) { st.current.t = 0; st.current.n = Math.min(SPOTS.length, e.ricochet) } }), [])
  useFrame(() => {
    const s = st.current; s.t += fx.dt
    for (let i = 0; i < SPOTS.length; i++) {
      const g = stamps.current[i], m = marks.current[i]; if (!g || !m) continue
      const t = s.t - i * 0.045, back = clamp((t - 0.09) / 0.33)
      g.visible = i < s.n && t > 0 && t < 0.42
      g.position.y = 0.04 + (t < 0.09 ? 1 - (Math.max(0, t) / 0.09) ** 2 : back * back * 0.9) * 1.3
      g.scale.setScalar(0.72 * (1 - 0.6 * back))
      m.visible = i < s.n && t > 0.08 && t < 1.2
    }
  })
  return <>{SPOTS.slice(0, n).map(([x, z, r], i) => <group key={i} position={[px(x, k), 0.012, z]} rotation={[0, r, 0]}>
    <M g={G.hard} c="#fbf6e8" s={[0.8, 0.012, 1]} />
    <mesh ref={e => { marks.current[i] = e }} geometry={G.hard} material={mat('#d8322a')} position={[0, 0.01, 0.12]} scale={[0.5, 0.006, 0.2]} visible={false} />
    <group ref={e => { stamps.current[i] = e }} visible={false}>
      <mesh geometry={G.box} position={[0, 0.14, 0]} scale={[0.98, 0.24, 0.46]}>{ghost}</mesh>
      <mesh geometry={G.handle} position={[0, 0.28, 0]} scale={[1.1, 0.8, 1.1]}>{ghost}</mesh>
    </group>
  </group>)}</>
}
