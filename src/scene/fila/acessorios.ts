import { InstancedMesh, MeshStandardMaterial, SphereGeometry } from 'three'
import type { BufferGeometry } from 'three'
import { Montador, caixa, capsula, cilindro, esfera, toro } from './geo.ts'

/** A fila muda de cara conforme as compras. Tudo é modelado no espaço da pessoa (pés em y=0, cabeça em y=1,4): basta copiar a matriz dela. */
export type Acessorio = 'festa' | 'oculos' | 'antenas' | 'coroa' | 'cafe' | 'chuva' | 'cao'
/** Melhoria que traz cada acessório para a fila. */
export const VEM_DE: Record<Acessorio, string> = { festa: 'bolo', oculos: 'sexta', antenas: 'ovni', coroa: 'ouro', cafe: 'cafezinho', chuva: 'chuva', cao: 'caramelo' }
export const NA_CABECA: Acessorio[] = ['festa', 'oculos', 'antenas', 'coroa']
export const TODOS = Object.keys(VEM_DE) as Acessorio[]
type Levels = Record<string, number>
export const tem = (l: Levels, a: Acessorio) => !!l[VEM_DE[a]]

const PI = Math.PI
export function geoAcessorio(a: Acessorio): BufferGeometry {
  const m = new Montador()
  if (a === 'festa') {
    m.add(cilindro(0.006, 0.13, 0.32, 14), '#e2567a', [0, 1.79, 0], [-0.08, 0, 0]).add(toro(0.095, 0.014, PI * 2, 14), '#ffc93c', [0, 1.73, 0], [PI / 2 - 0.08, 0, 0]).add(toro(0.05, 0.012, PI * 2, 12), '#3f8fc4', [0, 1.84, 0], [PI / 2 - 0.08, 0, 0]).add(esfera(0.045, 8, 6), '#ffc93c', [0, 1.96, -0.01])
  } else if (a === 'oculos') {
    for (const l of [-1, 1]) m.add(caixa(0.15, 0.1, 0.03, 0.012), '#17141a', [l * 0.09, 1.44, 0.25]).add(caixa(0.05, 0.02, 0.006), '#8fb7d8', [l * 0.09 - 0.03, 1.46, 0.268], [0, 0, 0.6]).add(caixa(0.02, 0.02, 0.26), '#17141a', [l * 0.225, 1.45, 0.12], [0, l * 0.2, 0])
    m.add(caixa(0.06, 0.02, 0.02), '#17141a', [0, 1.46, 0.255])
  } else if (a === 'antenas') {
    for (const l of [-1, 1]) m.add(cilindro(0.012, 0.012, 0.24, 6), '#5dbb63', [l * 0.12, 1.74, 0], [0, 0, -l * 0.35]).add(esfera(0.05, 10, 8), '#c6ff6b', [l * 0.165, 1.87, 0])
  } else if (a === 'coroa') {
    m.add(cilindro(0.19, 0.175, 0.09, 16), '#f5b92e', [0, 1.67, 0])
    for (let i = 0; i < 6; i++) { const g = i / 6 * PI * 2; m.add(cilindro(0.004, 0.05, 0.13, 6), '#ffcf4a', [Math.sin(g) * 0.16, 1.77, Math.cos(g) * 0.16]).add(esfera(0.024, 6, 5), i % 2 ? '#d8322a' : '#3f8fc4', [Math.sin(g) * 0.185, 1.67, Math.cos(g) * 0.185]) }
  } else if (a === 'cafe') {
    m.add(capsula(0.06, 0.2, 6), '#e0a878', [0.3, 0.98, 0.16], [-1.1, 0, 0]).add(cilindro(0.07, 0.05, 0.15, 12), '#fffaf0', [0.3, 1.1, 0.3]).add(cilindro(0.06, 0.06, 0.012, 12), '#4a2814', [0.3, 1.172, 0.3])
  } else if (a === 'chuva') {
    m.add(cilindro(0.014, 0.014, 1.15, 6), '#3a2c22', [-0.34, 1.42, 0.12]).add(esfera(0.025, 6, 5), '#3a2c22', [-0.3, 2.03, 0.1])
    for (let i = 0; i < 8; i++) m.add(new SphereGeometry(0.46, 3, 5, i / 8 * PI * 2, PI / 4, 0, PI * 0.42), i % 2 ? '#fff3dc' : ['#d8322a', '#3f8fc4', '#ffc93c', '#5fae72'][i / 2]!, [-0.3, 1.63, 0.1], [0, 0, 0], [1, 0.85, 1])
  } else { // caramelo na fila, sentado e com a própria senha
    const p = '#d18a45', c = '#f3d3a0', t = '#2b2118'
    m.add(esfera(0.17), p, [0.5, 0.19, 0.2], [0, 0, 0], [0.95, 1.1, 1.15]).add(esfera(0.12), c, [0.5, 0.25, 0.3], [0, 0, 0], [0.9, 1.2, 0.7]).add(esfera(0.15), p, [0.5, 0.5, 0.29]).add(esfera(0.075, 10, 8), c, [0.5, 0.46, 0.42]).add(esfera(0.03, 8, 6), t, [0.5, 0.49, 0.49])
    for (const l of [-1, 1]) m.add(esfera(0.022, 6, 5), t, [0.5 + l * 0.06, 0.54, 0.42]).add(esfera(0.07, 8, 6), '#8f5526', [0.5 + l * 0.15, 0.5, 0.28], [0, 0, l * 0.25], [0.45, 1.25, 0.8]).add(capsula(0.04, 0.16, 6), p, [0.5 + l * 0.08, 0.11, 0.36])
    m.add(caixa(0.13, 0.09, 0.01), '#fffaf0', [0.5, 0.33, 0.42], [-0.2, 0, 0.1])
  }
  return m.fim()
}
export function malhaAcessorio(a: Acessorio, n: number): InstancedMesh {
  const im = new InstancedMesh(geoAcessorio(a), new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, ...(a === 'chuva' ? { side: 2 as const } : {}) }), n)
  im.frustumCulled = false; im.visible = false; im.instanceMatrix.array.fill(0)
  return im
}
