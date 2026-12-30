import {
  BufferGeometry, CapsuleGeometry, Color, Euler, ExtrudeGeometry, Float32BufferAttribute, Group, Matrix4,
  MeshStandardMaterial, Quaternion, Shape, SphereGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type V3 = [number, number, number]
export interface Peca { g: BufferGeometry; c: string; p?: V3; r?: V3; s?: V3 | number }

/** Junta peças em uma só geometria com cor por vértice: cada parte articulada vira 1 draw call. */
export function fundir(pecas: Peca[]): BufferGeometry {
  const m = new Matrix4(), q = new Quaternion(), e = new Euler(), pos = new Vector3(), esc = new Vector3(), cor = new Color()
  const prontas = pecas.map(({ g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => {
    const n = g.index ? g.toNonIndexed() : g.clone()
    m.compose(pos.set(...p), q.setFromEuler(e.set(...r)), typeof s === 'number' ? esc.setScalar(s) : esc.set(...s))
    n.applyMatrix4(m)
    const total = n.getAttribute('position').count, cores = new Float32Array(total * 3)
    cor.set(c)
    for (let i = 0; i < total; i++) cor.toArray(cores, i * 3)
    n.setAttribute('color', new Float32BufferAttribute(cores, 3))
    return n
  })
  const final = mergeGeometries(prontas)
  prontas.forEach(g => g.dispose())
  new Set(pecas.map(p => p.g)).forEach(g => g.dispose())
  return final
}

/** Elipsoide. */
export const bola = (c: string, r: number, p: V3 = [0, 0, 0], s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]): Peca =>
  ({ g: new SphereGeometry(r, 24, 18), c, p, s, r: rot })

/** Cápsula entre dois pontos. */
export function tubo(c: string, a: V3, b: V3, raio: number): Peca {
  const va = new Vector3(...a), vb = new Vector3(...b), d = vb.clone().sub(va), l = d.length()
  const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()))
  const meio = va.add(vb).multiplyScalar(0.5)
  return { g: new CapsuleGeometry(raio, l, 5, 12), c, p: [meio.x, meio.y, meio.z], r: [e.x, e.y, e.z] }
}

/** Material cartoon: cor por vértice e uma borda de luz quente de fim de tarde. */
export function materialToon(roughness = 0.72) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 })
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      `float borda = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
      outgoingLight += (diffuseColor.rgb * 0.6 + 0.12) * vec3(1.0, 0.8, 0.52) * borda * 0.55;
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'eventos-toon'
  return m
}

export function geoCoracao(t: number) {
  const s = new Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(-0.25, -0.25, -0.55, -0.05, -0.55, 0.2)
  s.bezierCurveTo(-0.55, 0.52, -0.12, 0.58, 0, 0.27)
  s.bezierCurveTo(0.12, 0.58, 0.55, 0.52, 0.55, 0.2)
  s.bezierCurveTo(0.55, -0.05, 0.25, -0.25, 0, -0.5)
  const g = new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 10 })
  g.translate(0, 0, -0.08).scale(t, t, t)
  return g
}

const mq = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
export const menosMovimento = () => mq?.matches ?? false

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const suave = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t) }
export const trecho = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
export const mistura = (a: number, b: number, k: number) => a + (b - a) * k
export const amortece = (a: number, b: number, vel: number, dt: number) => a + (b - a) * (1 - Math.exp(-vel * dt))
export const passaDoPonto = (x: number) => { const t = clamp01(x) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t }

const QUADROS = 45
/**
 * Pré-aquecimento: nos primeiros quadros desenha o grupo minúsculo atrás do tampo da mesa, para compilar
 * shaders e subir geometria com as luzes e os passes reais. Depois some até ser usado.
 */
export function aquecer(g: Group, n: { current: number }) {
  if (n.current >= QUADROS) { g.visible = false; return }
  n.current++
  g.visible = true
  g.scale.setScalar(0.001)
  g.position.set(0, -0.5, -0.3)
}
export function acordar(g: Group, n: { current: number }) {
  n.current = QUADROS
  g.visible = true
  g.scale.setScalar(1)
  g.position.set(0, 0, 0)
}
