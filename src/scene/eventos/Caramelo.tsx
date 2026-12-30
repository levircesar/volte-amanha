import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { CapsuleGeometry, CatmullRomCurve3, Group, InstancedMesh, MeshStandardMaterial, Object3D, PerspectiveCamera, TorusGeometry, TubeGeometry, Vector3 } from 'three'
import { useWide } from '../kit.tsx'
import { on } from '../../game/bus.ts'
import { actions, useGame } from '../../game/engine.ts'
import { acordar, amortece, aquecer, bola, fundir, geoCoracao, materialToon, menosMovimento, mistura, suave, trecho, tubo } from './util.ts'

const PELO = '#d18a45', CLARO = '#f3d3a0', ESCURO = '#8f5526', TINTA = '#2b2118'
const Z = -0.65, CORACOES = 18
// [x do quadril, z do quadril, defasagem]: trote, pares diagonais juntos
const PATAS = [[0.15, 0.075, 0], [-0.16, -0.075, 0], [0.15, -0.075, Math.PI], [-0.16, 0.075, Math.PI]] as const

function criar() {
  const rabo = new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(-0.08, 0.06, 0), new Vector3(-0.1, 0.16, 0), new Vector3(-0.05, 0.24, 0)])
  return {
    corpo: fundir([
      { g: new CapsuleGeometry(0.115, 0.27, 8, 24), c: PELO, p: [0, 0.29, 0], r: [0, 0, Math.PI / 2] },
      bola(PELO, 0.132, [0.15, 0.3, 0]), bola(PELO, 0.122, [-0.16, 0.29, 0]),
      bola(CLARO, 0.105, [0.205, 0.275, 0], [0.8, 1, 0.85]), bola(CLARO, 0.1, [0, 0.235, 0], [1.9, 0.7, 0.85]),
      tubo(PELO, [0.17, 0.34, 0], [0.24, 0.42, 0], 0.08),
      { g: new TorusGeometry(0.088, 0.017, 10, 28), c: '#d8322a', p: [0.212, 0.392, 0], r: [Math.PI / 2, -0.7, 0] },
      bola('#ffc93c', 0.026, [0.295, 0.335, 0], [0.5, 1, 1]),
    ]),
    cabeca: fundir([
      bola(PELO, 0.128, [0.05, 0.07, 0], [1, 0.98, 1]),
      bola(CLARO, 0.074, [0.158, 0.042, 0], [1.15, 0.82, 0.95]), bola(CLARO, 0.045, [0.15, -0.005, 0], [1.3, 0.6, 1]),
      bola(TINTA, 0.03, [0.238, 0.07, 0], [0.8, 0.8, 1.15]), bola('#ffffff', 0.008, [0.254, 0.084, 0.012]),
      bola(TINTA, 0.025, [0.146, 0.108, 0.056]), bola(TINTA, 0.025, [0.146, 0.108, -0.056]),
      bola('#ffffff', 0.008, [0.167, 0.119, 0.054]), bola('#ffffff', 0.008, [0.167, 0.119, -0.05]),
      bola(CLARO, 0.02, [0.128, 0.152, 0.05], [0.7, 0.6, 1.1]), bola(CLARO, 0.02, [0.128, 0.152, -0.05], [0.7, 0.6, 1.1]),
      bola('#7c2f2a', 0.03, [0.2, 0.008, 0], [0.8, 0.35, 0.9]),
    ]),
    orelha: fundir([bola(ESCURO, 0.06, [0, -0.062, 0], [0.8, 1.25, 0.32]), bola(ESCURO, 0.036, [0, -0.005, 0], [1, 0.8, 0.7])]),
    lingua: fundir([bola('#f2738c', 0.035, [0.022, -0.028, 0], [0.4, 1.15, 0.75], [0, 0, 0.35])]),
    rabo: fundir([
      { g: new TubeGeometry(rabo, 18, 0.03, 10), c: PELO }, bola(PELO, 0.034), bola(CLARO, 0.04, [-0.047, 0.245, 0], [0.9, 1.15, 0.9]),
    ]),
    coxa: fundir([bola(PELO, 0.052, [0, -0.02, 0], [1.05, 1.35, 0.8]), tubo(PELO, [0, -0.02, 0], [0, -0.12, 0], 0.036)]),
    canela: fundir([tubo(PELO, [0, 0, 0], [0, -0.08, 0], 0.031), bola(CLARO, 0.042, [0.014, -0.103, 0], [1.25, 0.65, 0.95])]),
    coracao: geoCoracao(0.1),
    pelo: materialToon(0.8),
    vermelho: new MeshStandardMaterial({ color: '#ff4d5e', emissive: '#c81d3a', emissiveIntensity: 0.45, roughness: 0.35 }),
  }
}

/** Só existe durante o evento: malhas com visible=false ainda recebem raycast no three. */
function AreaDeCarinho() {
  const tela = useThree(s => s.gl.domElement)
  const antes = useRef<string | null>(null)
  const soltar = () => { if (antes.current !== null) { tela.style.cursor = antes.current; antes.current = null } }
  useEffect(() => () => { if (antes.current !== null) { tela.style.cursor = antes.current; antes.current = null } }, [tela])
  return (
    <mesh visible={false} position={[0, 0.3, 0]}
      onPointerDown={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); e.nativeEvent.stopPropagation(); actions.hitEvent() }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (antes.current === null) antes.current = tela.style.cursor; tela.style.cursor = 'pointer' }}
      onPointerOut={soltar}>
      <boxGeometry args={[1, 0.85, 0.6]} />
    </mesh>
  )
}

export default function Caramelo() {
  const ativo = useGame(s => s.event?.kind === 'caramelo')
  const kit = useMemo(criar, []), larga = useWide()
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  const fora = useRef<Group>(null), raiz = useRef<Group>(null), cabeca = useRef<Group>(null), rabo = useRef<Group>(null), lingua = useRef<Group>(null)
  const orelhaE = useRef<Group>(null), orelhaD = useRef<Group>(null), inst = useRef<InstancedMesh>(null)
  const coxas = useRef<(Group | null)[]>([]), canelas = useRef<(Group | null)[]>([])
  const quadros = useRef(0), molde = useMemo(() => new Object3D(), [])
  const st = useRef({
    modo: 'fora' as 'fora' | 'ativo' | 'feliz' | 'sair', t: 0, relogio: 0, x: 0, y: 0, z: Z, passo: 0, amp: 0, yaw: 0, olhar: 0, inclina: 0,
    sx: 0, sy: 0, sz: 0, fim: 1.3, ini: -0.4, pulo: -1, orelha: 0, orelhaV: 0, yAntes: 0, coracoes: 99,
  })
  const dados = useMemo(() => new Float32Array(CORACOES * 5), []) // x, y, z, atraso, tamanho

  useEffect(() => on('eventEnd', ({ kind, won }) => {
    const s = st.current
    if (kind !== 'caramelo' || s.modo !== 'ativo') return
    s.t = 0; s.sx = s.x; s.sy = s.y; s.sz = s.z; s.pulo = -1
    s.modo = won ? 'feliz' : 'sair'
    if (!won) return
    s.coracoes = 0
    for (let i = 0; i < CORACOES; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.12 + Math.random() * 0.24
      dados[i * 5] = s.x + Math.cos(a) * r; dados[i * 5 + 1] = Math.max(0, s.y) + 0.35 + Math.random() * 0.15
      dados[i * 5 + 2] = Z + Math.sin(a) * r * 0.6; dados[i * 5 + 3] = i * 0.075; dados[i * 5 + 4] = 0.7 + Math.random() * 0.7
    }
  }), [dados])

  useFrame(({ camera, size }, delta) => {
    const g = fora.current, r = raiz.current, cab = cabeca.current, im = inst.current
    if (!g || !r || !cab || !im) return
    const s = st.current, dt = Math.min(delta, 0.05), ev = useGame.getState().event, calmo = menosMovimento()
    if (ev?.kind === 'caramelo' && s.modo !== 'ativo') {
      const fov = camera instanceof PerspectiveCamera ? camera.fov : 50
      // Em telas estreitas o passeio encurta para ele ficar sempre ao alcance do toque.
      const meia = Math.tan(fov * Math.PI / 360) * camera.position.distanceTo(r.position.set(0, 0.25, Z)) * size.width / size.height
      s.fim = Math.max(0.12, Math.min(1.3, meia - 0.3))
      // Sobe à direita do monitor, para não atravessá-lo.
      s.ini = Math.max(-s.fim, mistura(-0.43, -1.02, larga) + 0.6); s.fim = Math.max(s.fim, s.ini + 0.08)
      s.modo = 'ativo'; s.t = 0; s.x = s.ini - 0.3; s.y = -0.8; s.z = -1.35; s.yaw = s.olhar = s.amp = s.inclina = 0; s.coracoes = 99
      acordar(g, quadros)
    }
    if (s.modo === 'fora') { aquecer(g, quadros); return }
    if (s.modo === 'ativo' && ev?.kind !== 'caramelo') { s.modo = 'sair'; s.pulo = -1 } // jogo reiniciado
    s.t += dt; s.relogio += dt
    const xAntes = s.x, f = s.fim, e = s.ini, pa = e + (f - e) * 0.29, pb = e + (f - e) * 0.72
    let olhando = 0, salto = 0, giro = 0

    if (s.modo === 'ativo' && ev) {
      const p = (ev.total - ev.left) * 9 / ev.total, h = suave(trecho(p, 0, 0.7))
      const alvo = p < 0.7 ? mistura(e - 0.3, e, h)
        : p < 3.8 ? mistura(e, pa, suave(trecho(p, 0.7, 2.2)))
        : p < 6.6 ? mistura(pa, pb, suave(trecho(p, 3.8, 5.4)))
        : mistura(pb, f, suave(trecho(p, 6.6, 8.3)))
      s.x = alvo; s.y = mistura(-0.8, 0, h) + Math.sin(h * Math.PI) * 0.45; s.z = mistura(-1.35, Z, h)
      salto = p < 0.7 ? 1 : 0
      olhando = (p > 2.1 && p < 3.7) || (p > 5.3 && p < 6.5) || p > 8.3 ? 1 : 0
    } else if (s.modo === 'feliz') {
      const k = suave(s.t / 0.3)
      s.y = mistura(s.sy, 0, k); s.z = mistura(s.sz, Z, k)
      s.x = mistura(s.sx, Math.max(e, Math.min(f, s.sx)), k)
      if (s.t < 1.5) { s.y += Math.abs(Math.sin(s.t / 1.5 * Math.PI * 3)) * (calmo ? 0.04 : 0.15); if (!calmo) giro = suave(s.t / 1.5) * Math.PI * 4 }
      olhando = 1
      if (s.t > 2.3) { s.modo = 'sair'; s.pulo = -1 }
    } else {
      if (s.pulo < 0) {
        s.y = amortece(s.y, 0, 12, dt); s.z = amortece(s.z, Z, 12, dt)
        s.x = Math.min(f, s.x + dt * 0.95)
        if (s.x >= f) { s.pulo = 0; s.sx = s.x }
      } else {
        s.pulo += dt / 0.7
        const h = Math.min(1, s.pulo)
        s.x = s.sx + h * 0.35; s.y = -h + Math.sin(h * Math.PI) * 0.45; s.z = mistura(Z, -1.35, h); salto = 1
        if (s.pulo >= 1) { if (s.coracoes > 4) { s.modo = 'fora'; g.visible = false; return } r.visible = false }
      }
    }
    if (s.pulo < 1) r.visible = true

    const dx = s.x - xAntes
    s.passo += dx * Math.PI * 2 / 0.38
    s.amp = amortece(s.amp, salto ? 0 : Math.min(1, dx / Math.max(dt, 0.001) / 0.35), 12, dt)
    s.yaw = amortece(s.yaw, olhando ? -0.6 : 0, 7, dt)
    s.olhar = amortece(s.olhar, olhando ? -0.8 : -0.12, 8, dt)
    s.inclina = amortece(s.inclina, olhando ? Math.sin(s.relogio * 1.9) * 0.28 : 0, 6, dt)
    const quique = Math.abs(Math.sin(s.passo)) * 0.022 * s.amp, resp = Math.sin(s.relogio * 9) * 0.006
    r.position.set(s.x, s.y + quique, s.z)
    r.rotation.set(0, s.yaw + giro, salto ? Math.sin(s.y * 2) * 0.18 : Math.sin(s.passo * 2) * 0.025 * s.amp)
    r.scale.set(1.12, 1.12 + resp, 1.12)
    cab.rotation.set(s.inclina, s.olhar, (olhando ? 0.2 : 0.04) + Math.sin(s.passo * 2 + 1) * 0.05 * s.amp + resp * 3)

    const feliz = s.modo === 'feliz'
    if (rabo.current) {
      const w = s.relogio * (calmo ? 7 : feliz ? 21 : 14)
      rabo.current.rotation.set(Math.sin(w) * 0.55, Math.sin(w) * 0.35, 0.1)
    }
    if (lingua.current) lingua.current.rotation.z = Math.sin(s.relogio * 11) * 0.18
    // Orelhas: mola puxada pelo movimento vertical
    const vy = (s.y + quique - s.yAntes) / Math.max(dt, 0.001); s.yAntes = s.y + quique
    s.orelhaV += (-140 * s.orelha - 11 * s.orelhaV - Math.max(-2, Math.min(2, vy)) * 45) * dt
    s.orelha = Math.max(-0.4, Math.min(1.5, s.orelha + s.orelhaV * dt))
    if (orelhaE.current) orelhaE.current.rotation.x = -0.28 - s.orelha
    if (orelhaD.current) orelhaD.current.rotation.x = 0.28 + s.orelha
    for (let i = 0; i < 4; i++) {
      const cx = coxas.current[i], cn = canelas.current[i], fase = s.passo + PATAS[i]![2]
      if (!cx || !cn) continue
      const frente = PATAS[i]![0] > 0
      cx.rotation.z = salto ? (frente ? 0.85 : -0.75) : Math.sin(fase) * 0.6 * s.amp
      cn.rotation.z = salto ? -0.4 : -Math.max(0, Math.cos(fase)) * 0.95 * s.amp
    }

    s.coracoes += dt
    im.visible = s.coracoes < 3.4
    if (im.visible) {
      for (let i = 0; i < CORACOES; i++) {
        const o = i * 5, idade = (s.coracoes - dados[o + 3]!) / 1.7
        const vivo = idade > 0 && idade < 1 ? Math.min(1, idade * 6) * Math.min(1, (1 - idade) * 3.5) : 0
        molde.position.set(dados[o]! + Math.sin(idade * 6 + i) * 0.06, dados[o + 1]! + Math.max(0, idade) * 0.75, dados[o + 2]!)
        molde.rotation.set(0, Math.sin(idade * 5 + i) * 0.5, Math.sin(idade * 4 + i * 2) * 0.25)
        molde.scale.setScalar(vivo * dados[o + 4]!)
        molde.updateMatrix(); im.setMatrixAt(i, molde.matrix)
      }
      im.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group ref={fora} visible={false}>
      <group ref={raiz} rotation-order="YXZ">
        {ativo && <AreaDeCarinho />}
        <mesh geometry={kit.corpo} material={kit.pelo} castShadow receiveShadow />
        <group ref={cabeca} position={[0.225, 0.43, 0]} rotation-order="YZX">
          <mesh geometry={kit.cabeca} material={kit.pelo} castShadow />
          <group ref={orelhaE} position={[0.03, 0.155, 0.105]}><mesh geometry={kit.orelha} material={kit.pelo} castShadow /></group>
          <group ref={orelhaD} position={[0.03, 0.155, -0.105]}><mesh geometry={kit.orelha} material={kit.pelo} castShadow /></group>
          <group ref={lingua} position={[0.2, 0.004, 0.012]}><mesh geometry={kit.lingua} material={kit.pelo} /></group>
        </group>
        <group ref={rabo} position={[-0.262, 0.335, 0]}><mesh geometry={kit.rabo} material={kit.pelo} castShadow /></group>
        {PATAS.map(([x, z], i) => (
          <group key={i} ref={g => { coxas.current[i] = g }} position={[x, 0.255, z]}>
            <mesh geometry={kit.coxa} material={kit.pelo} castShadow />
            <group ref={g => { canelas.current[i] = g }} position={[0, -0.125, 0]}><mesh geometry={kit.canela} material={kit.pelo} castShadow /></group>
          </group>
        ))}
      </group>
      <instancedMesh ref={inst} args={[kit.coracao, kit.vermelho, CORACOES]} frustumCulled={false} />
    </group>
  )
}
