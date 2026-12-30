import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, Object3D, RepeatWrapping, SRGBColorSpace, SphereGeometry, TorusGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { on } from '../../game/bus.ts'
import { useGame } from '../../game/engine.ts'
import { acordar, amortece, aquecer, bola, fundir, materialToon, menosMovimento, mistura, passaDoPonto, suave, trecho, tubo } from './util.ts'

const PELE = '#e0a37a', PELE2 = '#d48f68', GRISALHO = '#ece6da', TINTA = '#2b2118', CALCA = '#6b5a48', BONE = '#7fa893'
const BASE_Y = -1, BASE_Z = -2.2, PERGUNTAS = 7

function xadrez() {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const x = c.getContext('2d')
  if (x) {
    x.fillStyle = '#f3e6c8'; x.fillRect(0, 0, 64, 64)
    x.globalAlpha = 0.55; x.fillStyle = '#3f6fb0'; x.fillRect(0, 0, 30, 64); x.fillRect(0, 0, 64, 30)
    x.globalAlpha = 0.8; x.fillStyle = '#d8322a'; x.fillRect(45, 0, 4, 64); x.fillRect(0, 45, 64, 4)
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4
  return t
}
const repetir = <G extends CapsuleGeometry | SphereGeometry>(g: G, u: number, v: number) => {
  const a = g.getAttribute('uv'); for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v)
  return g
}

function criar() {
  const pano = xadrez(), manga = (l: number, r: number) => repetir(new CapsuleGeometry(r, l, 6, 18), 3, 3)
  const mao = [bola(PELE, 0.085, [0, -0.36, 0], [1, 1.05, 0.8]), bola(PELE, 0.032, [0.07, -0.34, 0.03], [0.9, 1.4, 0.9])]
  const camisa = materialToon(0.85); camisa.map = pano
  return {
    pano, camisa, pele: materialToon(0.62),
    torso: fundir([
      { g: repetir(new SphereGeometry(0.42, 36, 26), 14, 7), c: '#ffffff', p: [0, 0.5, 0], s: [1.08, 1.06, 0.86] },
      { g: repetir(new SphereGeometry(0.3, 28, 20), 10, 5), c: '#ffffff', p: [0, 0.74, -0.01], s: [1.45, 0.62, 0.88] },
    ]),
    detalhes: fundir([
      bola(PELE, 0.16, [0, 0.9, 0]), bola(GRISALHO, 0.1, [0.075, 0.885, 0.17], [0.95, 0.42, 0.7], [0.5, 0, -0.55]), bola(GRISALHO, 0.1, [-0.075, 0.885, 0.17], [0.95, 0.42, 0.7], [0.5, 0, 0.55]),
      bola(GRISALHO, 0.02, [0, 0.72, 0.302], [1, 1, 0.5]), bola(GRISALHO, 0.02, [0, 0.6, 0.348], [1, 1, 0.5]), bola(GRISALHO, 0.02, [0, 0.48, 0.364], [1, 1, 0.5]),
      { g: new RoundedBoxGeometry(0.17, 0.15, 0.03, 3, 0.014), c: '#e9d6b0', p: [0.21, 0.64, 0.295], r: [-0.22, 0.42, 0] },
      tubo('#24469c', [0.19, 0.67, 0.315], [0.19, 0.77, 0.29], 0.011), tubo('#d8322a', [0.23, 0.67, 0.3], [0.23, 0.76, 0.275], 0.011),
      bola(CALCA, 0.38, [0, 0.33, 0], [1.08, 0.6, 0.88]),
    ]),
    perna: fundir([tubo(CALCA, [0, 0, 0], [0, -0.27, 0], 0.115), bola('#4a3222', 0.12, [0, -0.345, 0.06], [0.95, 0.62, 1.4])]),
    braco: fundir([{ g: manga(0.24, 0.095), c: '#ffffff', p: [0, -0.15, 0] }]),
    antebraco: fundir([{ g: manga(0.16, 0.082), c: '#ffffff', p: [0, -0.12, 0] }]),
    punho: fundir([{ g: new CylinderGeometry(0.088, 0.088, 0.045, 20), c: GRISALHO, p: [0, -0.255, 0] }, ...mao]),
    dedo: fundir([tubo(PELE, [0, 0, 0], [0, -0.12, 0], 0.03)]),
    aberta: fundir([-0.05, -0.017, 0.017, 0.05].map((x, i) => tubo(PELE, [x, 0, 0], [x * 1.5, i === 0 || i === 3 ? -0.085 : -0.11, 0], 0.024))),
    papeis: fundir([
      { g: new RoundedBoxGeometry(0.36, 0.46, 0.025, 3, 0.012), c: '#a8693a' },
      { g: new RoundedBoxGeometry(0.31, 0.4, 0.012, 2, 0.005), c: '#fff6df', p: [0, -0.01, 0.019] }, { g: new RoundedBoxGeometry(0.31, 0.4, 0.012, 2, 0.005), c: '#fffdf4', p: [0.012, -0.02, 0.029], r: [0, 0, 0.05] },
      { g: new RoundedBoxGeometry(0.14, 0.05, 0.04, 2, 0.015), c: '#c9ccd0', p: [0, 0.21, 0.02] },
      ...[0.09, 0.04, -0.01, -0.06].map(y => ({ g: new RoundedBoxGeometry(0.2, 0.014, 0.006, 1, 0.002), c: '#8a8272', p: [0, y, 0.037] as [number, number, number] })),
      { g: new TorusGeometry(0.035, 0.008, 6, 20), c: '#d8322a', p: [0.08, -0.14, 0.037] },
    ]),
    cabeca: fundir([
      { g: new SphereGeometry(0.5, 44, 32), c: PELE, p: [0, 0.5, 0], s: [1, 1.02, 0.92] },
      { g: new SphereGeometry(0.42, 40, 28), c: PELE, p: [0, 0.3, 0.04], s: [1.12, 0.8, 0.95] },
      bola(PELE, 0.13, [0.52, 0.47, 0], [0.55, 1, 0.8]), bola(PELE, 0.13, [-0.52, 0.47, 0], [0.55, 1, 0.8]),
      bola(PELE2, 0.08, [0.55, 0.47, 0.035], [0.4, 0.95, 0.75]), bola(PELE2, 0.08, [-0.55, 0.47, 0.035], [0.4, 0.95, 0.75]),
      bola(PELE2, 0.125, [0, 0.42, 0.5], [1.05, 0.95, 0.9]),
      bola('#ee9377', 0.105, [0.3, 0.34, 0.365], [1, 0.8, 0.45], [0, 0.6, 0]), bola('#ee9377', 0.105, [-0.3, 0.34, 0.365], [1, 0.8, 0.45], [0, -0.6, 0]),
      bola('#fffaf0', 0.115, [0.19, 0.58, 0.405], [1, 1.15, 0.45]), bola('#fffaf0', 0.115, [-0.19, 0.58, 0.405], [1, 1.15, 0.45]),
      ...[1, -1].flatMap(l => [
        bola(GRISALHO, 0.13, [l * 0.45, 0.67, -0.06], [0.7, 1, 1.2]), bola(GRISALHO, 0.12, [l * 0.42, 0.62, -0.22], [0.8, 1.1, 1]), bola(GRISALHO, 0.07, [l * 0.485, 0.6, 0.1], [0.6, 1.3, 0.8]),
        { g: new TorusGeometry(0.165, 0.021, 12, 40), c: '#5a3a22', p: [l * 0.19, 0.575, 0.478] as [number, number, number] },
        tubo('#5a3a22', [l * 0.352, 0.6, 0.465], [l * 0.53, 0.56, 0.03], 0.014),
      ]),
      bola(GRISALHO, 0.3, [0, 0.55, -0.27], [1.35, 0.9, 0.8]),
      tubo('#5a3a22', [-0.035, 0.59, 0.485], [0.035, 0.59, 0.485], 0.016),
      // boné de feltro
      { g: new SphereGeometry(0.52, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), c: BONE, p: [0, 0.87, -0.02], s: [0.98, 0.54, 0.95] },
      { g: new TorusGeometry(0.515, 0.03, 12, 48), c: '#5f8a75', p: [0, 0.88, -0.02], r: [Math.PI / 2, 0, 0], s: [0.98, 0.94, 1] },
      bola('#5f8a75', 0.36, [0, 0.91, 0.4], [1.02, 0.1, 0.8], [0.02, 0, 0]), bola('#5f8a75', 0.045, [0, 1.15, -0.02], [1, 0.6, 1]),
      bola('#ffc93c', 0.07, [0, 1.01, 0.43], [1, 0.9, 0.3], [-0.45, 0, 0]),
    ]),
    bigode: fundir([1, -1].flatMap(l => [
      bola(GRISALHO, 0.13, [l * 0.1, 0.3, 0.485], [1, 0.52, 0.55], [0, l * 0.25, l * -0.28]), bola(GRISALHO, 0.075, [l * 0.215, 0.268, 0.455], [1.1, 0.5, 0.6], [0, l * 0.5, l * 0.3]),
    ])),
    pupila: fundir([bola(TINTA, 0.055, [0, 0, 0], [1, 1.1, 0.4]), bola('#ffffff', 0.017, [0.018, 0.024, 0.017], [1, 1, 0.5])]),
    palpebra: fundir([bola(PELE2, 0.123, [0, -0.135, 0], [1, 1.14, 0.7])]),
    sobrancelha: fundir([{ g: new CapsuleGeometry(0.036, 0.13, 6, 14), c: GRISALHO, r: [0, 0, Math.PI / 2] }]),
    boca: fundir([bola('#6b2321', 0.1, [0, 0, 0], [1, 1, 0.45]), bola('#ee7f86', 0.06, [0, -0.045, 0.012], [1, 0.6, 0.6])]),
    sorriso: fundir([{ g: new TorusGeometry(0.15, 0.017, 10, 30, Math.PI * 0.8), c: '#6b2321', r: [0, 0, Math.PI * 1.1] }]),
    interroga: fundir([
      { g: new TorusGeometry(0.06, 0.022, 10, 26, Math.PI * 1.35), c: '#ffffff', p: [0, 0.05, 0], r: [0, 0, -Math.PI * 0.4] },
      bola('#ffffff', 0.022, [-0.057, 0.069, 0]),
      tubo('#ffffff', [0.018, -0.007, 0], [0, -0.05, 0], 0.022), bola('#ffffff', 0.028, [0, -0.125, 0]),
    ]),
    brilho: new MeshStandardMaterial({ roughness: 0.4, emissive: '#ffb52e', emissiveIntensity: 0.25 }),
  }
}

type Modo = 'fora' | 'ativo' | 'venceu' | 'perdeu'

export default function Osvaldo() {
  const kit = useMemo(criar, [])
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  const fora = useRef<Group>(null), raiz = useRef<Group>(null), corpo = useRef<Group>(null), cabeca = useRef<Group>(null)
  const ombroE = useRef<Group>(null), ombroD = useRef<Group>(null), coto = useRef<Group>(null), cotoE = useRef<Group>(null)
  const pernaE = useRef<Group>(null), pernaD = useRef<Group>(null), prancheta = useRef<Group>(null)
  const dedo = useRef<Mesh>(null), aberta = useRef<Mesh>(null), boca = useRef<Mesh>(null), sorriso = useRef<Mesh>(null), bigode = useRef<Mesh>(null)
  const pupilas = useRef<(Mesh | null)[]>([]), palpebras = useRef<(Mesh | null)[]>([]), sobr = useRef<(Mesh | null)[]>([])
  const inst = useRef<InstancedMesh>(null), quadros = useRef(0), molde = useMemo(() => new Object3D(), [])
  const st = useRef({
    modo: 'fora' as Modo, t: 0, relogio: 0, fala: 0, pisca: 0, proximo: 2, q: 0, qv: 0, tam: 1, dedo: 0, acena: 0, ombros: 0, ler: 0,
    x: 0, z: BASE_Z, yaw: 0, passo: 0, anda: 0, marcas: 0, sobe: 0, riso: 0,
  })

  useLayoutEffect(() => {
    const c = new Color()
    for (let i = 0; i < PERGUNTAS; i++) inst.current?.setColorAt(i, c.set(['#ffc93c', '#d8322a', '#f3e6c8'][i % 3]!))
  }, [kit])
  useEffect(() => {
    const a = on('bossHit', ({ damage }) => {
      const s = st.current
      s.qv += (2 + Math.min(damage, 8) * 0.65) * (menosMovimento() ? 0.35 : 1)
      s.pisca = 0.2 + Math.min(damage, 8) * 0.03
      s.fala = 1.9
    })
    const b = on('bossEnd', ({ won }) => { const s = st.current; if (s.modo === 'ativo') { s.modo = won ? 'venceu' : 'perdeu'; s.t = 0 } })
    return () => { a(); b() }
  }, [])

  useFrame((_, delta) => {
    const g = fora.current, r = raiz.current, cp = corpo.current, cb = cabeca.current, im = inst.current
    if (!g || !r || !cp || !cb || !im) return
    const s = st.current, boss = useGame.getState().boss, calmo = menosMovimento()
    let dt = Math.min(delta, 0.05)
    if (boss && s.modo !== 'ativo') {
      s.modo = 'ativo'; s.t = 0; s.fala = 2.6; s.q = s.qv = s.dedo = s.acena = s.ombros = s.ler = s.x = s.yaw = s.anda = s.marcas = s.sobe = s.riso = 0
      s.z = BASE_Z; s.tam = mistura(0.6, 1, boss.hp / boss.max)
      acordar(g, quadros)
    }
    if (s.modo === 'fora') { aquecer(g, quadros); return }
    if (s.modo === 'ativo' && !boss) { s.modo = 'fora'; g.visible = false; return } // jogo reiniciado
    if (s.modo !== 'ativo') dt *= useGame.getState().stats.bossExit // o Caio leva ele até a porta
    s.t += dt; s.relogio += dt
    const t = s.t, w = s.relogio
    let some = 1, yawAlvo = 0, vel = 0, murcha = 0, dedoAlvo = 0, acenaAlvo = 0, ombrosAlvo = 0, lerAlvo = 0, risoAlvo = 0, treme = 0

    if (s.modo === 'ativo' && boss) {
      s.sobe = Math.min(1, s.sobe + dt / 1.1)
      s.fala = Math.max(0, s.fala - dt)
      s.tam = amortece(s.tam, mistura(0.6, 1, boss.hp / boss.max), 5, dt)
      dedoAlvo = s.fala > 0.25 && s.sobe > 0.6 ? 1 : 0
    } else {
      s.sobe = Math.min(1, s.sobe + dt / 1.1); s.fala = 0
      if (s.modo === 'venceu') {
        risoAlvo = 1
        murcha = suave(trecho(t, 0.5, 2.3))
        treme = calmo ? 0 : Math.sin(trecho(t, 0.5, 2.3) * Math.PI)
        s.tam = amortece(s.tam, mistura(0.6, 0.4, murcha), 6, dt)
        acenaAlvo = t > 2.4 && t < 4.4 ? 1 : 0
        if (t > 4.5) { yawAlvo = Math.PI / 2; vel = 1.5 }
        some = 1 - suave(trecho(s.x, 3.2, 3.7))
        if (s.x > 3.7) { s.modo = 'fora'; g.visible = false; return }
      } else {
        lerAlvo = t > 0.1 && t < 1.7 ? 1 : 0
        ombrosAlvo = t > 1.8 && t < 2.9 ? 1 : 0
        if (t > 3.1) { yawAlvo = Math.PI * 0.93; vel = 2 }
        some = 1 - suave(trecho(-s.z, 8, 9))
        if (s.z < -9) { s.modo = 'fora'; g.visible = false; return }
      }
    }
    s.yaw = amortece(s.yaw, yawAlvo, 5, dt)
    s.anda = amortece(s.anda, vel ? 1 : 0, 6, dt)
    s.x += Math.sin(s.yaw) * vel * s.anda * dt; s.z += Math.cos(s.yaw) * vel * s.anda * dt
    s.passo += vel * s.anda * dt * 5.2
    s.dedo = amortece(s.dedo, dedoAlvo, 9, dt); s.acena = amortece(s.acena, acenaAlvo, 7, dt)
    s.ombros = amortece(s.ombros, ombrosAlvo, 9, dt); s.ler = amortece(s.ler, lerAlvo, 7, dt); s.riso = amortece(s.riso, risoAlvo, 6, dt)

    // Mola do amasso: q > 0 achata, q < 0 estica
    s.qv += (-190 * s.q - 9 * s.qv) * dt
    s.q = Math.max(-0.3, Math.min(0.42, s.q + s.qv * dt))

    const resp = Math.sin(w * 2.1) * 0.012, bal = Math.sin(s.passo)
    r.position.set(s.x, BASE_Y - 1.8 * (1 - passaDoPonto(s.sobe)) + Math.abs(bal) * 0.05 * s.anda, s.z)
    r.rotation.set(0, s.yaw, bal * 0.06 * s.anda)
    r.scale.setScalar(Math.max(0.001, some))
    cp.scale.set(1 + resp + s.q * 0.12, 1 - resp - s.q * 0.16, 1 + resp)
    const sz = Math.sin(w * 31) * 0.05 * treme
    cb.position.set(sz * 0.6, 0.9 + resp - s.q * 0.12 + s.ombros * -0.03, 0.02)
    cb.scale.set(s.tam * (1 + s.q * 0.55 + sz), s.tam * (1 - s.q - sz), s.tam * (1 + s.q * 0.4))
    cb.rotation.set(
      s.ler * 0.3 + s.q * 0.35 - s.dedo * 0.05,
      Math.sin(w * 0.7) * 0.1 * (1 - s.ler),
      Math.sin(w * 1.1) * 0.05 + Math.sin(w * 11) * 0.22 * treme + s.ombros * 0.2 + bal * 0.07 * s.anda)

    // Braço que pergunta (à esquerda de quem olha): repouso, dedo em riste, aceno e "fazer o quê?"
    const alto = Math.max(s.dedo, s.acena), osc = Math.sin(w * 8.2)
    if (ombroD.current) ombroD.current.rotation.set(mistura(-0.2, 0, alto) + bal * 0.5 * s.anda, 0, mistura(mistura(-0.18, -1.1, alto), -0.65, s.ombros))
    if (coto.current) coto.current.rotation.set(mistura(-0.5, -0.12, Math.max(alto, s.ombros)), 0, mistura(-1.89 * alto, -1.35, s.ombros) + s.acena * osc * 0.38 + s.dedo * Math.sin(w * 9) * 0.07 * Math.min(1, s.fala))
    if (dedo.current) dedo.current.scale.setScalar(Math.max(0.001, s.dedo * (1 - s.acena)))
    if (aberta.current) aberta.current.scale.setScalar(Math.max(0.35, s.acena, s.ombros))
    // Braço da prancheta
    if (ombroE.current) ombroE.current.rotation.set(mistura(-0.45, -0.8, s.ler) * (1 - s.ombros), 0, mistura(0.18, 0.65, s.ombros))
    if (cotoE.current) cotoE.current.rotation.set(mistura(mistura(-1.25, -1.45, s.ler), -0.2, s.ombros), 0, mistura(-0.35, 1.3, s.ombros))
    if (prancheta.current) prancheta.current.rotation.set(mistura(1.45, 1.75, s.ler), 0, mistura(0.3, 0, s.ler))
    if (pernaE.current) pernaE.current.rotation.x = -bal * 0.6 * s.anda
    if (pernaD.current) pernaD.current.rotation.x = bal * 0.6 * s.anda

    // Rosto
    s.pisca = Math.max(0, s.pisca - dt)
    if ((s.proximo -= dt) <= 0) { s.proximo = 2.2 + Math.random() * 2.6; s.pisca = Math.max(s.pisca, 0.13) }
    const falando = s.fala > 0 ? Math.min(1, s.fala * 3) : 0
    const fecha = s.pisca > 0 ? 1 : mistura(mistura(0.2, 0.34, s.ler), 0.42, s.riso)
    const abre = falando * (0.35 + 0.65 * Math.abs(Math.sin(w * 10.5) * Math.sin(w * 6.3 + 1)))
    for (let i = 0; i < 2; i++) {
      const l = i ? -1 : 1, pu = pupilas.current[i], pa = palpebras.current[i], so = sobr.current[i]
      if (pu) pu.position.set(l * 0.185 + Math.sin(w * 0.9) * 0.018, 0.572 - s.ler * 0.045 - s.dedo * 0.008, 0.458)
      if (pa) pa.scale.y = amortece(pa.scale.y, fecha, 38, dt)
      if (so) { so.position.y = 0.785 + falando * 0.035 + s.riso * 0.03 + s.ombros * 0.045 - s.q * 0.06; so.rotation.z = l * (-0.14 - falando * 0.12 - s.riso * 0.1) }
    }
    if (boca.current) { boca.current.scale.set(1 - abre * 0.25, Math.max(0.06, abre * 0.85), 1); boca.current.visible = s.riso < 0.5 }
    if (sorriso.current) { sorriso.current.visible = s.riso > 0.05; sorriso.current.scale.setScalar(Math.max(0.01, s.riso)) }
    if (bigode.current) { bigode.current.position.y = abre * 0.022 + s.riso * 0.02; bigode.current.rotation.z = Math.sin(w * 13) * 0.05 * falando }

    // Interrogações em volta da cabeça
    s.marcas = amortece(s.marcas, s.modo === 'ativo' && s.sobe > 0.7 ? 1 : 0, 5, dt)
    im.visible = s.marcas > 0.01
    if (im.visible) {
      const pop = 1 + Math.max(0, s.fala - 1.4) * 0.7
      for (let i = 0; i < PERGUNTAS; i++) {
        const a = i / PERGUNTAS * Math.PI * 2 + w * (calmo ? 0.08 : 0.35)
        molde.position.set(s.x + Math.cos(a) * 0.92, 0.42 + Math.sin(i * 2.4) * 0.24 + Math.sin(w * 1.5 + i * 1.7) * 0.06, s.z - 0.15 + Math.sin(a) * 0.35) // passa por trás do rosto, nunca na frente
        molde.rotation.set(0, Math.sin(w * 1.2 + i) * 0.45, Math.sin(w * 1.7 + i * 2) * 0.22)
        molde.scale.setScalar(s.marcas * pop * (0.85 + (i % 3) * 0.22))
        molde.updateMatrix(); im.setMatrixAt(i, molde.matrix)
      }
      im.instanceMatrix.needsUpdate = true
    }
  })

  const { pele, camisa } = kit
  return (
    <group ref={fora} visible={false}>
      <group ref={raiz}>
        <group ref={pernaE} position={[0.17, 0.42, 0]}><mesh geometry={kit.perna} material={pele} castShadow /></group>
        <group ref={pernaD} position={[-0.17, 0.42, 0]}><mesh geometry={kit.perna} material={pele} castShadow /></group>
        <group ref={corpo}>
          <mesh geometry={kit.torso} material={camisa} castShadow receiveShadow />
          <mesh geometry={kit.detalhes} material={pele} />
          <group ref={ombroD} position={[-0.42, 0.78, 0]}>
            <mesh geometry={kit.braco} material={camisa} castShadow />
            <group ref={coto} position={[0, -0.32, 0]}>
              <mesh geometry={kit.antebraco} material={camisa} castShadow />
              <mesh geometry={kit.punho} material={pele} castShadow />
              <mesh ref={dedo} geometry={kit.dedo} material={pele} position={[0.03, -0.42, 0]} />
              <mesh ref={aberta} geometry={kit.aberta} material={pele} position={[0, -0.41, 0]} />
            </group>
          </group>
          <group ref={ombroE} position={[0.42, 0.78, 0]}>
            <mesh geometry={kit.braco} material={camisa} castShadow />
            <group ref={cotoE} position={[0, -0.32, 0]}>
              <mesh geometry={kit.antebraco} material={camisa} castShadow />
              <mesh geometry={kit.punho} material={pele} castShadow />
              <group ref={prancheta} position={[-0.08, -0.4, 0.07]}><mesh geometry={kit.papeis} material={pele} castShadow /></group>
            </group>
          </group>
        </group>
        <group ref={cabeca} position={[0, 0.9, 0]}>
          <mesh geometry={kit.cabeca} material={pele} castShadow receiveShadow />
          <mesh ref={bigode} geometry={kit.bigode} material={pele} />
          <mesh ref={boca} geometry={kit.boca} material={pele} position={[0, 0.17, 0.425]} />
          <mesh ref={sorriso} geometry={kit.sorriso} material={pele} position={[0, 0.27, 0.45]} />
          {[1, -1].map((l, i) => (
            <group key={l}>
              <mesh ref={m => { pupilas.current[i] = m }} geometry={kit.pupila} material={pele} />
              <mesh ref={m => { palpebras.current[i] = m }} geometry={kit.palpebra} material={pele} position={[l * 0.19, 0.717, 0.408]} />
              <mesh ref={m => { sobr.current[i] = m }} geometry={kit.sobrancelha} material={pele} position={[l * 0.19, 0.785, 0.485]} />
            </group>
          ))}
        </group>
      </group>
      <instancedMesh ref={inst} args={[kit.interroga, kit.brilho, PERGUNTAS]} frustumCulled={false} />
    </group>
  )
}
