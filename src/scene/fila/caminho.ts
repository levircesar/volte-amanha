import { CatmullRomCurve3, Vector3 } from 'three'

/** Lugares 0..DETALHADOS-1: visitantes detalhados. Daí em diante, a multidão. */
export const DETALHADOS = 8
const PASSO_FRENTE = 0.74, PASSO = 0.47, RES = 0.08

const pts: [number, number][] = [[-0.55, -1.6], [-1.2, -2.05], [-1.95, -2.45], [-2.65, -3], [-2.75, -3.7], [-2.1, -4.15], [0, -4.2], [2.1, -4.2]]
let lado = 1
for (let z = -4.2; z > -11.5; z -= 1.25) { pts.push([lado * 2.75, z - 0.62], [lado * 2.1, z - 1.25], [0, z - 1.25], [-lado * 2.1, z - 1.25]); lado = -lado }
pts.push([lado * 1.2, -12.9], [0, -13.6], [0, -15.2])
lado = 1
for (let z = -16; z > -30; z -= 1.1) { pts.push([lado * 2, z], [lado * 4.6, z - 0.55], [lado * 2, z - 1.1]); lado = -lado }

const curva = new CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
curva.arcLengthDivisions = 3000
const total = curva.getLength(), n = Math.floor(total / RES)
const X = new Float32Array(n + 1), Z = new Float32Array(n + 1), v = new Vector3()
for (let i = 0; i <= n; i++) { curva.getPointAt(i / n, v); X[i] = v.x; Z[i] = v.z }

export const lugaresMax = Math.floor((total - DETALHADOS * PASSO_FRENTE) / PASSO) + DETALHADOS
export interface Ponto { x: number; z: number; rumo: number }
/** Posição e direção (rumo ao guichê) de um lugar fracionário. corredor 0..1 abre a passagem do chefão (x -0,5..1,8 até z=-10). */
export function lugar(i: number, corredor: number, out: Ponto) {
  const s = i <= DETALHADOS ? i * PASSO_FRENTE : DETALHADOS * PASSO_FRENTE + (i - DETALHADOS) * PASSO
  const f = Math.min(n - 1.001, Math.max(0, s / total * n)), a = Math.floor(f), k = f - a
  let x = X[a]! + (X[a + 1]! - X[a]!) * k
  const z = Z[a]! + (Z[a + 1]! - Z[a]!) * k
  if (corredor > 0.001 && z < -3.4 && z > -10) x += ((x > 0.75 ? 2.05 + (x - 0.75) / 2.2 * 1 : -0.75 - (0.75 - x) / 3.7 * 2.35) - x) * corredor
  out.x = x; out.z = z
  const b = Math.min(n, a + 3), c = Math.max(0, a - 2)
  out.rumo = Math.atan2(X[c]! - X[b]!, Z[c]! - Z[b]!)
}
