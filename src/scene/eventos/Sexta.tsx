import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry, PointLight, Shape, ShapeGeometry, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import type { Camera } from 'three'
import { ehSexta, useGame } from '../../game/engine.ts'
import { acordar, amortece, aquecer, fundir, materialToon, menosMovimento, passaDoPonto, tubo } from './util.ts'

const CONFETES = 240, POR_CORDA = 27, LARGURA = 7.8, TOPO = 1.7, CHAO = -1.1, Z = -3
const CORES = ['#d8322a', '#ffc93c', '#24469c', '#7fa893', '#f3e6c8', '#f07f3c', '#e86a92']
const LUZES = [[-1.9, 1.5, -1.5], [1.9, 1.6, -1.3], [0, 1.8, -4.2]] as const

/** Altura da corda: três barrigas entre as paredes. */
const corda = (x: number) => { const u = ((x / LARGURA + 0.5) * 3) % 1; return -0.2 * (1 - (u * 2 - 1) ** 2) }

function geoGlobo() {
  const g = new SphereGeometry(0.17, 20, 13).toNonIndexed(), p = g.getAttribute('position')
  const cores = new Float32Array(p.count * 3), c = new Color(), m = new Vector3()
  for (let i = 0; i < p.count; i += 3) { // tom por azulejo: os dois triângulos do mesmo quadrado combinam
    m.set(0, 0, 0)
    for (let j = 0; j < 3; j++) { m.x += p.getX(i + j) / 3; m.y += p.getY(i + j) / 3; m.z += p.getZ(i + j) / 3 }
    const a = Math.floor((Math.atan2(m.z, m.x) / Math.PI + 1) * 10), b = Math.floor(Math.acos(Math.max(-1, Math.min(1, m.y / m.length()))) / Math.PI * 13)
    const v = Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1
    c.setHSL(0.1 + v * 0.5, 0.35, 0.55 + v * 0.4)
    for (let j = 0; j < 3; j++) c.toArray(cores, (i + j) * 3)
  }
  g.setAttribute('color', new Float32BufferAttribute(cores, 3)); g.computeVertexNormals()
  return g
}

function criar() {
  const pts = Array.from({ length: 61 }, (_, i) => { const x = (i / 60 - 0.5) * LARGURA * 0.9999; return new Vector3(x, corda(x), 0) })
  const f = new Shape()
  f.moveTo(-0.1, 0); f.lineTo(0.1, 0); f.lineTo(0.1, -0.27); f.lineTo(0, -0.18); f.lineTo(-0.1, -0.27); f.closePath()
  const confete = new PlaneGeometry(0.05, 0.032)
  return {
    linha: fundir([{ g: new TubeGeometry(new CatmullRomCurve3(pts), 90, 0.009, 6), c: '#f3e6c8' }]),
    fio: fundir([tubo('#2b2118', [0, 0.14, 0], [0, 2.2, 0], 0.006), tubo('#a8693a', [0, 0.15, 0], [0, 0.2, 0], 0.035)]),
    bandeira: new ShapeGeometry(f) as BufferGeometry, confete: confete as BufferGeometry, globo: geoGlobo(),
    pintura: materialToon(),
    papel: new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8 }),
    espelho: new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.18, metalness: 0.35, emissive: '#5b4a35', emissiveIntensity: 0.5 }),
  }
}

/** Altura do topo do quadro no plano z dado: a festa desce até caber na câmera. */
const raio = new Vector3()
function topoVisivel(camera: Camera, z: number) {
  raio.set(0, 1, 0.5).unproject(camera).sub(camera.position)
  return raio.z < -1e-4 ? camera.position.y + raio.y * (z - camera.position.z) / raio.z : 9
}

export default function Sexta() {
  const kit = useMemo(criar, [])
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  const fora = useRef<Group>(null), varal = useRef<Group>(null), globo = useRef<Group>(null)
  const flags = useRef<InstancedMesh>(null), papeis = useRef<InstancedMesh>(null), luzes = useRef<(PointLight | null)[]>([])
  const quadros = useRef(0), molde = useMemo(() => new Object3D(), [])
  const st = useRef({ ativo: false, desce: 0, luz: 0, t: 0, alto: 1, resta: 0 })
  const dados = useMemo(() => new Float32Array(CONFETES * 5), []) // x, y, z, queda, giro

  useLayoutEffect(() => {
    const c = new Color()
    for (let i = 0; i < POR_CORDA * 2; i++) flags.current?.setColorAt(i, c.set(CORES[(i * 3 + (i >= POR_CORDA ? 1 : 0)) % CORES.length]!))
    for (let i = 0; i < CONFETES; i++) papeis.current?.setColorAt(i, c.set(CORES[i % CORES.length]!))
  }, [kit])

  useFrame(({ camera }, delta) => {
    const g = fora.current, v = varal.current, b = globo.current, fl = flags.current, pa = papeis.current
    if (!g || !v || !b || !fl || !pa) return
    const s = st.current, dt = Math.min(delta, 0.05), calmo = menosMovimento(), e = useGame.getState(), festa = e.event?.kind === 'sexta' && ehSexta(e.dia) // a festa é só na sexta de verdade
    if (festa && !s.ativo) {
      acordar(g, quadros)
      if (s.resta <= 0) { s.desce = 0; s.alto = Math.min(1.9, topoVisivel(camera, Z) - 0.14) }
      for (let i = 0; i < CONFETES; i++) if (s.resta <= 0 || dados[i * 5 + 1]! < CHAO) semear(dados, i, TOPO + Math.random() * 3)
    }
    s.ativo = festa
    s.luz = amortece(s.luz, festa ? 1 : 0, festa ? 2.2 : 3, dt)
    s.t += dt
    for (let i = 0; i < LUZES.length; i++) {
      const l = luzes.current[i]; if (!l) continue
      if (s.luz < 0.004) { l.intensity = 0; continue }
      // Matiz deslizando devagar; respiração de 0,4 Hz, bem abaixo de 3 lampejos por segundo.
      l.color.setHSL((s.t * (calmo ? 0.02 : 0.07) + i / 3) % 1, 0.8, 0.58)
      l.intensity = 7 * s.luz * (calmo ? 0.8 : 0.82 + 0.18 * Math.sin(s.t * 2.5 + i * 2.1))
    }
    if (festa) s.resta = 1
    else if (s.resta > 0) s.resta = Math.max(0, s.resta - dt / 5) // tempo para o confete assentar
    if (s.resta <= 0) { aquecer(g, quadros); return }

    s.desce = festa ? Math.min(1, s.desce + dt / 0.9) : Math.max(0, s.desce - dt / 0.8)
    const k = festa ? passaDoPonto(s.desce) : s.desce * s.desce
    s.alto = amortece(s.alto, Math.min(1.9, topoVisivel(camera, Z) - 0.14), 1.5, dt)
    v.position.y = s.alto + (1 - k) * 1.5
    b.position.y = s.alto - 0.3 + (1 - k) * 1.9
    v.visible = b.visible = s.desce > 0
    if (!calmo) b.rotation.y += dt * 0.7
    if (v.visible) {
      for (let i = 0; i < POR_CORDA * 2; i++) {
        const tras = i >= POR_CORDA, n = i % POR_CORDA, x = ((n + 0.5) / POR_CORDA - 0.5) * LARGURA
        molde.position.set(x, corda(x) + (tras ? 0.16 : 0), tras ? -0.75 : 0)
        molde.rotation.set(calmo ? 0.05 : Math.sin(s.t * 2.1 + x * 1.3 + (tras ? 2 : 0)) * 0.28 + (1 - k) * 0.6, 0, Math.sin(n * 7.3) * 0.06)
        molde.scale.setScalar(1)
        molde.updateMatrix(); fl.setMatrixAt(i, molde.matrix)
      }
      fl.instanceMatrix.needsUpdate = true
    }
    const visiveis = calmo ? CONFETES / 4 : CONFETES
    pa.count = visiveis
    for (let i = 0; i < visiveis; i++) {
      const o = i * 5
      if (dados[o + 1]! < CHAO && festa) semear(dados, i, TOPO + Math.random() * 0.6)
      dados[o + 1]! -= dados[o + 3]! * dt * (calmo ? 0.6 : 1)
      const y = dados[o + 1]!, w = dados[o + 4]!
      molde.position.set(dados[o]! + Math.sin(s.t * 1.4 + w * 9) * 0.12, y, dados[o + 2]!)
      if (calmo) molde.rotation.set(0.4, w, w); else molde.rotation.set(s.t * w * 1.6 + i, s.t * w + i * 2, i)
      molde.scale.setScalar(y < CHAO ? 0 : Math.min(1, (y - CHAO) * 5))
      molde.updateMatrix(); pa.setMatrixAt(i, molde.matrix)
    }
    pa.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      {/* Sempre montadas com intensidade 0: mudar o número de luzes recompilaria todos os materiais da cena. */}
      {LUZES.map((p, i) => <pointLight key={i} ref={l => { luzes.current[i] = l }} position={p} intensity={0} distance={7.5} decay={2} />)}
      <group ref={fora} visible={false}>
        <group ref={varal} position={[0, 1.9, Z]}>
          <mesh geometry={kit.linha} material={kit.pintura} />
          <mesh geometry={kit.linha} material={kit.pintura} position={[0, 0.16, -0.75]} />
          <instancedMesh ref={flags} args={[kit.bandeira, kit.papel, POR_CORDA * 2]} frustumCulled={false} />
        </group>
        <group ref={globo} position={[1.3, 1.6, Z + 0.2]}>
          <mesh geometry={kit.globo} material={kit.espelho} />
          <mesh geometry={kit.fio} material={kit.pintura} />
        </group>
        <instancedMesh ref={papeis} args={[kit.confete, kit.papel, CONFETES]} frustumCulled={false} />
      </group>
    </>
  )
}

function semear(d: Float32Array, i: number, y: number) {
  const o = i * 5
  d[o] = (Math.random() - 0.5) * 6; d[o + 1] = y; d[o + 2] = -0.95 - Math.random() * 3.4
  d[o + 3] = 0.5 + Math.random() * 0.5; d[o + 4] = 1 + Math.random() * 1.6
}
