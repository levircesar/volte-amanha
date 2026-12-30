import { LatheGeometry, SphereGeometry, Vector2 } from 'three'
import type { BufferGeometry } from 'three'
import type { Visitor } from '../../game/types.ts'
import { Montador, caixa, capsula, cilindro, esfera, hash, toro } from './geo.ts'

type Prop = NonNullable<Visitor['prop']>
export type Pose = 'solto' | 'carrega' | 'abraca' | 'ombro'
export interface Corpo { tronco: BufferGeometry; perna: BufferGeometry; braco: BufferGeometry; cabeca: BufferGeometry; olhos: BufferGeometry; sobr: BufferGeometry; prop: BufferGeometry | null; pose: Pose }

const PI = Math.PI
const CALCAS = ['#34507a', '#5a4636', '#4d5f4a', '#6b4a63', '#3d4654'], ACENTOS = ['#ffc93c', '#d8322a', '#24469c', '#2f9c95', '#e0672f']
const torno = (p: readonly (readonly [number, number])[], seg = 24) => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), seg)
/** Multiplica os canais de um hex (#rgb ou #rrggbb). */
function tom(hex: string, k: number, kgb = k) {
  const h = hex.replace('#', ''), c = h.length === 3 ? [...h].map(x => x + x).join('') : h
  return '#' + [0, 2, 4].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * (i ? kgb : k)))).toString(16).padStart(2, '0')).join('')
}

/** Objetos levados na frente ou nas costas; óculos e boné são modelados na cabeça. */
const PROPS: Record<Prop, { pose: Pose; criar: (() => BufferGeometry) | null }> = {
  oculos: { pose: 'solto', criar: null },
  bone: { pose: 'solto', criar: null },
  bolo: { pose: 'carrega', criar: () => {
    const m = new Montador(), y = 0.86, z = 0.43
    m.add(cilindro(0.24, 0.2, 0.025, 24), '#fdf6e6', [0, y, z]).add(cilindro(0.18, 0.18, 0.09, 24), '#c98546', [0, y + 0.06, z]).add(cilindro(0.185, 0.185, 0.03, 24), '#fff1d6', [0, y + 0.105, z]).add(cilindro(0.18, 0.18, 0.07, 24), '#c98546', [0, y + 0.15, z])
    m.add(cilindro(0.19, 0.192, 0.045, 24), '#f48fb1', [0, y + 0.2, z])
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, s = Math.sin(a), c = Math.cos(a); m.add(capsula(0.024, 0.03 + (i % 3) * 0.022, 8), '#f48fb1', [s * 0.182, y + 0.17 - (i % 3) * 0.01, z + c * 0.182]).add(esfera(0.024, 8, 6), '#d8322a', [s * 0.14, y + 0.235, z + c * 0.14]) }
    for (const x of [-0.05, 0, 0.05]) m.add(cilindro(0.01, 0.01, 0.09, 8), '#5bb0d8', [x, y + 0.265, z]).add(esfera(0.018, 8, 6), '#ffc93c', [x, y + 0.325, z], [0, 0, 0], [0.8, 1.5, 0.8])
    return m.fim()
  } },
  xerox: { pose: 'carrega', criar: () => {
    const m = new Montador()
    for (let i = 0; i < 13; i++) m.add(caixa(0.32, 0.024, 0.24), i % 4 === 2 ? '#dfe6ea' : '#fffaf0', [Math.sin(i * 2.3) * 0.018, 0.85 + i * 0.026, 0.4 + Math.cos(i * 1.7) * 0.014], [0, Math.sin(i * 1.9) * 0.16, 0])
    m.add(caixa(0.2, 0.26, 0.006), '#fffaf0', [0.17, 1.06, 0.5], [0.4, 0.3, -0.5]).add(caixa(0.34, 0.03, 0.03, 0.01), '#d8322a', [0, 1.0, 0.525])
    return m.fim()
  } },
  pasta: { pose: 'abraca', criar: () => {
    const m = new Montador(), R = [0.12, 0, 0.1] as const
    for (let i = 0; i < 6; i++) m.add(caixa(0.28, 0.36, 0.012), i % 2 ? '#fff8e4' : '#f0e2bd', [-0.02 + Math.sin(i * 3) * 0.03, 0.98 + (i % 3) * 0.02, 0.27 + i * 0.013], [0.12, 0, 0.1 + Math.sin(i * 2) * 0.09])
    m.add(caixa(0.36, 0.4, 0.032, 0.012), '#e0a53a', [0, 0.93, 0.375], R).add(caixa(0.36, 0.42, 0.032, 0.012), '#c98d2a', [0, 0.94, 0.25], R)
    m.add(caixa(0.2, 0.09, 0.012), '#fffaf0', [0, 1.0, 0.4], R).add(caixa(0.13, 0.014, 0.012), '#24469c', [0, 1.0, 0.406], R).add(caixa(0.022, 0.41, 0.012), '#d8322a', [0.13, 0.93, 0.394], R)
    return m.fim()
  } },
  cadeira: { pose: 'ombro', criar: () => { // cadeira de plástico pendurada no ombro
    const m = new Montador(), b = '#f7f7f2', s = '#dcdcd4'
    m.add(caixa(0.4, 0.05, 0.4, 0.02), b).add(caixa(0.4, 0.07, 0.04, 0.02), b, [0, 0.4, -0.2]).add(caixa(0.4, 0.05, 0.04, 0.02), b, [0, 0.08, -0.18])
    for (const x of [-0.17, -0.085, 0, 0.085, 0.17]) m.add(caixa(0.05, 0.36, 0.03, 0.012), b, [x, 0.22, -0.19])
    for (const x of [-0.17, 0.17]) { for (const z of [-0.17, 0.17]) m.add(cilindro(0.026, 0.02, 0.4, 8), s, [x, -0.2, z]); m.add(caixa(0.045, 0.035, 0.36, 0.015), b, [x * 1.12, 0.2, -0.02]).add(cilindro(0.018, 0.018, 0.2, 8), s, [x * 1.12, 0.1, 0.13]) }
    return m.fim().rotateX(0.5).rotateZ(0.45).rotateY(0.35).translate(-0.38, 0.76, -0.16)
  } },
}

type Cabelo = 'coque' | 'cacheado' | 'longo' | 'curto' | 'careca'
function estilo(v: Visitor, h: number): Cabelo {
  if (/^(dona|dra|sra|tia|vó|irmã)[\s.]/i.test(v.name)) return (['coque', 'cacheado', 'longo'] as const)[h % 3]!
  if (/^(seu|dr|sr|tio|vô|padre)[\s.]/i.test(v.name)) return (['careca', 'curto', 'careca'] as const)[h % 3]!
  if (v.name.split(' ')[0]!.toLowerCase().endsWith('a')) return (['longo', 'cacheado', 'coque'] as const)[h % 3]!
  return h % 3 ? 'curto' : 'cacheado'
}

function cabeca(v: Visitor, h: number, est: Cabelo) {
  const m = new Montador(), pele = v.skin, cab = v.hair, esc = tom(pele, 0.88), rubor = tom(pele, 1, 0.85)
  m.add(esfera(0.25, 24, 18), pele, [0, 0, 0], [0, 0, 0], [1, 1.03, 0.96]).add(esfera(0.16, 18, 12), pele, [0, -0.13, 0.04], [0, 0, 0], [1.1, 0.85, 1])
  m.add(cilindro(0.08, 0.1, 0.16, 14), esc, [0, -0.27, -0.01]).add(esfera(0.045, 14, 10), esc, [0, -0.03, 0.255], [0, 0, 0], [1.05, 0.9, 1])
  for (const l of [-1, 1]) m.add(esfera(0.06, 12, 8), pele, [l * 0.25, -0.02, 0], [0, 0, 0], [0.5, 1, 0.8]).add(esfera(0.03, 8, 6), esc, [l * 0.272, -0.02, 0.015], [0, 0, 0], [0.4, 1, 0.8]).add(esfera(0.045, 12, 8), rubor, [l * 0.155, -0.085, 0.178], [0, l * 0.7, 0], [1, 0.7, 0.3])
  const calota = (r: number, arco: number, inc: number) => m.add(new SphereGeometry(r, 24, 10, 0, PI * 2, 0, PI * arco), cab, [0, 0.012, -0.008], [inc, 0, 0], [1, 1.04, 1])
  if (v.prop === 'bone') {
    const c = ACENTOS[h % ACENTOS.length]!, l2 = '#fff8e4'
    calota(0.26, 0.5, -0.85)
    m.add(new SphereGeometry(0.272, 24, 10, 0, PI * 2, 0, PI * 0.46), c, [0, 0.045, -0.005], [-0.1, 0, 0]).add(cilindro(0.18, 0.18, 0.022, 24), tom(c, 0.8), [0, 0.1, 0.27], [0.14, 0, 0], [1.05, 1, 0.95])
    m.add(esfera(0.022, 8, 6), l2, [0, 0.318, -0.03]).add(caixa(0.13, 0.08, 0.02), l2, [0, 0.185, 0.248], [-0.45, 0, 0])
  } else if (est === 'careca') {
    for (let i = 0; i < 9; i++) { const a = PI / 2 + 0.25 + i / 8 * (PI - 0.5); m.add(esfera(0.068, 10, 8), cab, [Math.sin(a) * 0.235, Math.sin(i) * 0.012, Math.cos(a) * 0.225]) }
    for (const x of [-0.05, 0, 0.05]) m.add(toro(0.12, 0.007, PI * 0.8, 12), cab, [x, 0.17, -0.03], [0, PI / 2, 0.2])
  } else if (est === 'cacheado') {
    calota(0.262, 0.48, -0.5)
    for (let i = 0; i < 26; i++) { const y = 1 - i / 25 * 1.15, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, z = Math.cos(a) * rr; if (z > 0.35 && y < 0.62) continue; m.add(esfera(0.085, 9, 7), i % 3 ? cab : tom(cab, 1.12), [Math.sin(a) * rr * 0.25, y * 0.25 + 0.03, z * 0.24 - 0.015]) }
  } else {
    calota(0.264, 0.5, -0.5)
    m.add(esfera(0.13, 14, 10), cab, [0.07, 0.19, 0.12], [0.5, 0.3, -0.35], [1.25, 0.5, 0.75])
    if (est === 'coque') m.add(esfera(0.115, 16, 12), cab, [0, 0.3, -0.07]).add(toro(0.075, 0.02), ACENTOS[h % 5]!, [0, 0.235, -0.055], [PI / 2 - 0.2, 0, 0]).add(esfera(0.022, 8, 6), '#ffc93c', [-0.262, -0.095, 0.02]).add(esfera(0.022, 8, 6), '#ffc93c', [0.262, -0.095, 0.02])
    if (est === 'longo') { m.add(capsula(0.17, 0.26, 16), cab, [0, -0.15, -0.12], [0.05, 0, 0], [1.42, 1, 0.8]); for (const l of [-1, 1]) m.add(capsula(0.055, 0.24, 10), cab, [l * 0.242, -0.13, 0.03], [0, 0, l * 0.08]) }
    if (est === 'curto') for (const l of [-1, 1]) m.add(caixa(0.03, 0.11, 0.07, 0.013), cab, [l * 0.243, 0, 0.055])
  }
  if (est === 'careca' && h % 2 === 0) for (const l of [-1, 1]) m.add(capsula(0.026, 0.07, 10), cab, [l * 0.045, -0.08, 0.252], [0, 0, l * 1.15]) // bigode
  if (v.prop === 'oculos') {
    for (const l of [-1, 1]) m.add(toro(0.083, 0.013, PI * 2, 24), '#3a2418', [l * 0.098, 0.035, 0.27]).add(cilindro(0.008, 0.008, 0.26, 6), '#3a2418', [l * 0.215, 0.045, 0.14], [PI / 2, 0, l * -0.24])
    m.add(capsula(0.01, 0.03, 6), '#3a2418', [0, 0.04, 0.278], [0, 0, PI / 2])
  }
  return m.fim({ y0: -0.34, y1: -0.12, min: 0.75 })
}

export function montar(v: Visitor): Corpo {
  const h = hash(v.id), est = estilo(v, h), saia = est === 'coque' || est === 'longo', calca = CALCAS[(h >>> 4) % CALCAS.length]!, ac = ACENTOS[(h >>> 7) % ACENTOS.length]!
  const larg = 0.94 + (h >>> 10) % 5 * 0.04, camisa = v.shirt, escura = tom(camisa, 0.8), t = new Montador()
  t.add(torno([[0.02, 0.52], [0.225, 0.52], [0.262, 0.62], [0.275, 0.76], [0.262, 0.9], [0.235, 1.02], [0.17, 1.12], [0.09, 1.17], [0, 1.18]]), camisa, [0, 0, 0], [0, 0, 0], [larg, 1, 0.84])
  if (saia) t.add(torno([[0, 0.4], [0.3, 0.26], [0.33, 0.26], [0.3, 0.4], [0.262, 0.6], [0.02, 0.6]]), calca, [0, 0, 0], [0, 0, 0], [larg, 1, 0.86])
  else t.add(torno([[0, 0.42], [0.18, 0.44], [0.25, 0.54], [0.262, 0.6], [0.02, 0.62]]), calca, [0, 0, 0], [0, 0, 0], [larg, 1, 0.85])
  t.add(toro(0.258, 0.02), saia ? ac : '#4a3020', [0, 0.605, 0], [PI / 2, 0, 0], [larg, 0.85, 1.2]).add(toro(0.105, 0.032), escura, [0, 1.135, 0.005], [PI / 2 + 0.15, 0, 0])
  if (h % 3 === 0) for (let i = 0; i < 4; i++) t.add(toro([0.266, 0.272, 0.258, 0.236][i]!, 0.013, PI * 2, 28), ac, [0, 0.7 + i * 0.1, 0], [PI / 2, 0, 0], [larg, 0.84, 1]) // listras
  else {
    for (let i = 0; i < 4; i++) t.add(esfera(0.016, 8, 6), '#fff8e4', [0, 0.69 + i * 0.105, [0.232, 0.232, 0.222, 0.194][i]!])
    t.add(caixa(0.11, 0.11, 0.02), escura, [-0.12, 0.93, 0.196], [-0.15, -0.45, 0]).add(cilindro(0.008, 0.008, 0.09, 6), '#24469c', [-0.12, 1.0, 0.196])
  }
  const perna = new Montador().add(capsula(0.092, 0.34, 12), saia ? v.skin : calca, [0, -0.24, 0]).add(caixa(0.155, 0.11, 0.28, 0.05), saia ? ac : '#3a2a20', [0, -0.465, 0.045]).fim()
  const braco = new Montador().add(esfera(0.088, 14, 10), camisa).add(capsula(0.076, 0.16, 12), camisa, [0, -0.11, 0]).add(toro(0.074, 0.014), escura, [0, -0.225, 0], [PI / 2, 0, 0])
    .add(capsula(0.056, 0.18, 12), v.skin, [0, -0.32, 0]).add(esfera(0.076, 14, 10), v.skin, [0, -0.47, 0.005], [0, 0, 0], [0.85, 1.05, 1]).add(capsula(0.024, 0.04, 8), v.skin, [0, -0.45, 0.075], [0.5, 0, 0]).fim()
  const o = new Montador(), s = new Montador()
  for (const l of [-1, 1]) {
    o.add(esfera(0.064, 16, 12), '#fffdf6', [l * 0.095, 0, 0.212], [0, 0, 0], [0.92, 1.12, 0.62]).add(esfera(0.034, 12, 8), '#2b1a12', [l * 0.088, -0.004, 0.243], [0, 0, 0], [1, 1.1, 0.5]).add(esfera(0.011, 6, 5), '#ffffff', [l * 0.088 + 0.012, 0.016, 0.259])
    s.add(capsula(0.015, 0.075, 8), tom(v.hair, 0.8), [l * 0.1, 0, 0], [0, l * 0.3, PI / 2 - l * 0.12])
  }
  const def = v.prop ? PROPS[v.prop] : undefined
  return { tronco: t.fim({ y0: 0.4, y1: 0.8, min: 0.7 }), perna, braco, cabeca: cabeca(v, h, est), olhos: o.fim(), sobr: s.fim(), prop: def?.criar?.() ?? null, pose: def?.pose ?? 'solto' }
}
