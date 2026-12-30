import { BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, Euler, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import type { Material, Object3D, Texture } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type V3 = readonly [number, number, number]
export const CHAO = -1

export interface Peca { objeto: Object3D; liberar(): void }

export const esfera = (r: number, w = 16, h = 12) => new SphereGeometry(r, w, h)
/** Peças finas viram caixa simples (12 triângulos); as grandes ganham quina redonda. */
export const caixa = (w: number, h: number, d: number, r = 0.02): BufferGeometry => {
  const min = Math.min(w, h, d)
  return min < 0.03 || r < 0.01 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, r >= 0.04 && min > 0.1 ? 2 : 1, Math.min(r, min / 2.01))
}
export const capsula = (r: number, l: number, seg = 10) => new CapsuleGeometry(r, l, seg > 9 ? 4 : 2, seg)
export const cilindro = (rt: number, rb: number, h: number, seg = 18) => new CylinderGeometry(rt, rb, h, seg)
export const toro = (r: number, t: number, arco = Math.PI * 2, seg = 20) => new TorusGeometry(r, t, 6, seg, arco)

const m = new Matrix4(), q = new Quaternion(), e = new Euler(), p = new Vector3(), s = new Vector3(), cor = new Color()

/** Junta formas coloridas por vértice numa só geometria indexada (um draw call). */
export class Montador {
  private partes: BufferGeometry[] = []
  private comParte: boolean
  constructor(comParte = false) { this.comParte = comParte }
  /** parte: usado só pela multidão, escolhe qual cor da instância pinta o vértice. */
  add(g: BufferGeometry, tinta: string, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], esc: V3 = [1, 1, 1], parte = 0): this {
    const n = new BufferGeometry(), c = g.getAttribute('position').count
    n.setAttribute('position', g.getAttribute('position')); n.setAttribute('normal', g.getAttribute('normal'))
    n.setIndex(g.index ?? Array.from({ length: c }, (_, i) => i))
    n.applyMatrix4(m.compose(p.set(...pos), q.setFromEuler(e.set(...rot)), s.set(...esc)))
    const cores = new Float32Array(c * 3)
    cor.set(tinta)
    for (let i = 0; i < c; i++) cor.toArray(cores, i * 3)
    n.setAttribute('color', new BufferAttribute(cores, 3))
    if (this.comParte) n.setAttribute('parte', new BufferAttribute(new Float32Array(c).fill(parte), 1))
    this.partes.push(n)
    return this
  }
  /** sombra: escurece a base, um falso AO entre y0 (escuro) e y1 (claro). */
  fim(sombra?: { y0: number; y1: number; min: number }): BufferGeometry {
    const g = mergeGeometries(this.partes)
    if (!g) throw new Error('fila: geometrias incompatíveis')
    if (sombra) {
      const pos = g.getAttribute('position'), c = g.getAttribute('color')
      for (let i = 0; i < pos.count; i++) {
        const k = Math.min(1, Math.max(0, (pos.getY(i) - sombra.y0) / (sombra.y1 - sombra.y0)))
        const f = sombra.min + (1 - sombra.min) * k * k * (3 - 2 * k)
        c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f)
      }
    }
    this.partes = []
    return g
  }
}

export function liberarTudo(o: Object3D) {
  o.traverse(x => {
    const y = x as Object3D & { geometry?: BufferGeometry; material?: Material & { map?: Texture | null }; dispose?: () => void }
    y.geometry?.dispose(); y.material?.map?.dispose(); y.material?.dispose(); y.dispose?.()
  })
}

/** Aleatório com semente: a sala nasce sempre igual. */
export function sorteio(semente: number) {
  let a = semente
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
export const aprox = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt))
