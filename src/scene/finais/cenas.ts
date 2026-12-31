import { BackSide, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import type { BufferGeometry, Object3D } from 'three'
import type { Visitor } from '../../game/types.ts'
import { Montador, caixa, capsula, cilindro, esfera, liberarTudo, toro } from '../fila/geo.ts'
import type { V3 } from '../fila/geo.ts'
import { suave, passaDoPonto, trecho } from '../eventos/util.ts'
import { Pessoa } from '../setor/pessoa.ts'
import { placaMesh } from '../setor/index.tsx'

/** Uma cena de encerramento. Origem no chão, no meio do salão; o público está em +z. */
export interface Cena { objeto: Group; atualizar(t: number, calmo: boolean): void; liberar(): void }
const PI = Math.PI, OURO = '#ffc93c', VERM = '#d8322a', AZUL = '#24469c', ESC = '#2b2118', CREME = '#fffaf0', MAD = '#a8693a', ACO = '#8f9aa3', BRONZE = '#b0702c'
const FESTA = [OURO, VERM, '#5bb0d8', '#5fae72', '#f48fb1', '#8e4a9e']
const gente = (id: string, skin: string, shirt: string, hair: string, prop?: Visitor['prop']): Visitor => ({ id, name: id, skin, shirt, hair, lines: [], ...(prop ? { prop } : {}) })
const VOCE = gente('voce-mesmo', '#c98d5c', '#7fa893', '#3a2418')

class Palco {
  objeto = new Group(); mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
  private pessoas: Pessoa[] = []
  grupo(p: V3 = [0, 0, 0], pai: Object3D = this.objeto) { const g = new Group(); g.position.set(...p); pai.add(g); return g }
  por(m: Montador, pai: Object3D = this.objeto, sombra = true) { const o = new Mesh(m.fim(), this.mat); o.castShadow = sombra; o.receiveShadow = true; pai.add(o); return o }
  luz(g: BufferGeometry, cor: [number, number, number], opacity = 1, pai: Object3D = this.objeto) { const o = new Mesh(g, new MeshBasicMaterial({ color: cor as unknown as number, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, fog: false, side: DoubleSide })); (o.material as MeshBasicMaterial).color.setRGB(...cor); pai.add(o); return o }
  pessoa(v: Visitor, p: V3, ry = 0, sentada = false) { const x = new Pessoa(v, this.mat, sentada); x.raiz.position.set(...p); x.raiz.rotation.y = ry; this.objeto.add(x.raiz); this.pessoas.push(x); return x }
  /** Confete que cai em laço. */
  confete(n = 60, largura = 3.6) {
    const pecas = Array.from({ length: n }, (_, i) => { const m = new Montador().add(caixa(0.06, 0.035, 0.004), FESTA[i % FESTA.length]!); const o = this.por(m, this.objeto, false); o.userData = { x: (Math.sin(i * 12.9) * 0.5) * largura, z: Math.cos(i * 7.7) * 0.9, f: (i * 0.618) % 1, v: 0.5 + (i % 5) * 0.09 }; return o })
    return (t: number, desde = 0) => { for (const o of pecas) { const u = o.userData as { x: number; z: number; f: number; v: number }, k = ((t - desde) * u.v * 0.45 + u.f) % 1; o.visible = t > desde + u.f * 0.8; o.position.set(u.x + Math.sin(t * 2 + u.f * 9) * 0.12, 2.9 - k * 2.9, u.z); o.rotation.set(t * 4 + u.f * 9, t * 2.6, u.f * 6) } }
  }
  fim(atualizar: Cena['atualizar']): Cena { return { objeto: this.objeto, atualizar, liberar: () => { this.pessoas.forEach(p => p.liberar()); liberarTudo(this.objeto) } } }
}
const pulo = (t: number, f: number, calmo: boolean) => calmo ? 0 : Math.abs(Math.sin(t * 6 + f)) * 0.12
function festeja(p: Pessoa, t: number, f: number, calmo: boolean) { p.corpo.position.y = pulo(t, f, calmo); p.bracoE.rotation.set(-2.7 + Math.sin(t * 9 + f) * 0.3, 0, -0.25); p.bracoD.rotation.set(-2.7 - Math.sin(t * 9 + f) * 0.3, 0, 0.25); p.cranio.rotation.z = Math.sin(t * 6 + f) * 0.12 }
const aparece = (o: Object3D, t: number, em: number, dur = 0.45, base = 1) => { const k = trecho(t, em, em + dur); o.visible = k > 0; o.scale.setScalar(Math.max(0.001, passaDoPonto(k)) * base) }
/** Carimbo redondo no plano, com texto. */
function marca(texto: string, cor: string, tam: number) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!
  x.strokeStyle = x.fillStyle = cor; x.lineWidth = 13; x.beginPath(); x.arc(128, 128, 116, 0, PI * 2); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 98, 0, PI * 2); x.stroke()
  x.translate(128, 128); x.rotate(-0.22); x.font = '900 48px Impact, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 0, 0, 176)
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace
  return new Mesh(new PlaneGeometry(tam, tam), new MeshStandardMaterial({ map, transparent: true, roughness: 0.8, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }))
}
function cachorro(p: Palco, faixa: boolean) {
  const g = p.grupo(), PELO = '#d18a45', CLARO = '#f3d3a0'
  const m = new Montador().add(esfera(0.3), PELO, [0, 0.32, -0.04], [0, 0, 0], [1, 1.1, 1.05]).add(esfera(0.22), CLARO, [0, 0.42, 0.13], [0, 0, 0], [0.9, 1.25, 0.7]).add(capsula(0.2, 0.25, 14), PELO, [0, 0.62, 0.03])
  for (const l of [-1, 1]) m.add(capsula(0.08, 0.34, 12), PELO, [l * 0.14, 0.24, 0.24]).add(esfera(0.1), CLARO, [l * 0.15, 0.06, 0.32], [0, 0, 0], [1, 0.65, 1.3]).add(esfera(0.18), PELO, [l * 0.25, 0.17, 0], [0, 0, 0], [0.8, 0.9, 1.3])
  if (faixa) m.add(toro(0.29, 0.045, PI * 2, 32), '#2f8f4a', [0, 0.45, 0.03], [PI / 2 - 0.12, 0.62, 0], [1, 1, 1.5]).add(toro(0.3, 0.02, PI * 2, 32), OURO, [0, 0.45, 0.035], [PI / 2 - 0.12, 0.62, 0], [1, 1, 1.5])
  p.por(m, g)
  const cab = p.grupo([0, 0.84, 0.1], g), c = new Montador().add(esfera(0.27, 24, 18), PELO, [0, 0.12, 0], [0, 0, 0], [1.05, 0.95, 1]).add(esfera(0.15), CLARO, [0, 0.05, 0.24], [0, 0, 0], [1, 0.75, 1]).add(esfera(0.054), ESC, [0, 0.11, 0.385], [0, 0, 0], [1.2, 0.8, 0.8]).add(esfera(0.05), '#e8607a', [0.03, -0.055, 0.33], [0, 0, 0], [0.9, 1.3, 0.4])
  for (const l of [-1, 1]) c.add(esfera(0.042), ESC, [l * 0.115, 0.19, 0.235]).add(esfera(0.014), CREME, [l * 0.108, 0.205, 0.273]).add(esfera(0.13), '#8f5526', [l * 0.27, 0.11, -0.015], [0, 0, l * 0.25], [0.45, 1.25, 0.8])
  p.por(c, cab)
  const rabo = p.grupo([0, 0.18, -0.32], g); p.por(new Montador().add(capsula(0.06, 0.3, 10), PELO, [0, 0.16, -0.08], [-0.5, 0, 0]).add(esfera(0.08), CLARO, [0, 0.33, -0.17]), rabo)
  return { g, cab, rabo }
}
/** Nuvenzinha de sumiço. */
function fumaca(p: Palco, pos: V3) {
  const g = p.grupo(pos), b = Array.from({ length: 11 }, (_, i) => { const o = p.por(new Montador().add(esfera(0.24, 12, 9), i % 2 ? CREME : '#dfe6ea'), g, false); o.userData.a = i / 11 * PI * 2; return o })
  return (k: number) => { g.visible = k > 0 && k < 1; b.forEach((o, i) => { const a = o.userData.a as number, r = 0.15 + k * 0.75; o.position.set(Math.cos(a) * r, (i % 4) * 0.42 + k * 0.4, Math.sin(a) * r * 0.5); o.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, k * 1.05) * PI) * (0.9 + (i % 3) * 0.25))) }) }
}

const CENAS: Record<string, () => Cena> = {
  padrao() {
    const p = new Palco(), voce = p.pessoa(VOCE, [0, 0, 0]), senha = p.grupo([0, 1.02, 0.42]); senha.add(placaMesh({ t: 'SENHA|1.000.000', w: 0.44, h: 0.28, p: [0, 0, 0] }))
    const foco = p.luz(cilindro(0.35, 1.15, 3, 32).translate(0, 1.5, 0), [1.5, 1.2, 0.7], 0.12)
    const queda = p.grupo([0, 0, -0.35]), pl = placaMesh({ t: 'FALTA UM|DOCUMENTO', w: 1.75, h: 0.72, p: [0, 0, 0], fundo: VERM, cor: CREME }); queda.add(pl)
    p.por(new Montador().add(caixa(1.85, 0.82, 0.05), ESC, [0, 0, -0.035]).add(cilindro(0.015, 0.015, 2.4), ACO, [-0.7, 1.55, -0.03]).add(cilindro(0.015, 0.015, 2.4), ACO, [0.7, 1.55, -0.03]), queda)
    return p.fim((t, calmo) => {
      const cai = trecho(t, 8.2, 8.65), triste = suave(trecho(t, 8.7, 9.6)); foco.visible = !calmo || t > 0
      queda.position.y = 3.6 - cai * cai * 1.5 + (cai >= 1 && !calmo ? Math.exp(-(t - 8.65) * 4) * Math.abs(Math.sin((t - 8.65) * 14)) * 0.16 : 0); queda.rotation.z = cai >= 1 ? Math.sin(t * 1.3) * 0.012 : 0
      voce.bracoE.rotation.x = -1.15 + triste * 0.95; voce.bracoD.rotation.x = -1.15 + triste * 0.95; senha.position.y = 1.02 - triste * 0.98; senha.rotation.x = -triste * 1.35; senha.position.z = 0.42 + triste * 0.35
      voce.cranio.rotation.x = triste * 0.5; voce.corpo.position.y = calmo ? 0 : (1 - triste) * Math.abs(Math.sin(t * 3)) * 0.05; voce.corpo.rotation.x = triste * 0.1
    })
  },
  papel() {
    const p = new Palco(), voce = p.pessoa(VOCE, [0, 0, 0.1])
    // paredões de processo carimbado dos dois lados; no meio, a prateleira vazia
    for (const l of [-1, 1]) for (let i = 0; i < 3; i++) {
      const m = new Montador(), n = 26 - i * 6
      for (let k = 0; k < n; k++) m.add(caixa(0.5, 0.055, 0.38, 0.008), k % 6 === 2 ? OURO : k % 9 === 4 ? '#5bb0d8' : CREME, [Math.sin(k * 2.7 + i) * 0.035, 0.03 + k * 0.06, Math.cos(k * 1.9) * 0.02], [0, Math.sin(k * 5.1 + i) * 0.12, 0])
      const o = p.por(m); o.position.set(l * (1.65 - i * 0.42), 0, -0.55 + i * 0.32)
    }
    const m = new Montador(); for (const y of [0.5, 1.05, 1.6]) m.add(caixa(1.1, 0.05, 0.36, 0.01), MAD, [0, y, -1.15]); for (const l of [-1, 1]) m.add(caixa(0.06, 1.75, 0.36, 0.01), MAD, [l * 0.55, 0.87, -1.15]); p.por(m)
    p.objeto.add(placaMesh({ t: 'PAPEL EM BRANCO', w: 0.95, h: 0.2, p: [0, 1.82, -0.95], fundo: OURO }))
    const folha = p.grupo([0, 0, 0]); p.por(new Montador().add(caixa(0.3, 0.4, 0.01), CREME).add(caixa(0.2, 0.09, 0.016), VERM, [0, 0, 0], [0, 0, 0.18]), folha)
    const aviso = p.grupo([0, 1.02, 0.5]); aviso.add(placaMesh({ t: 'ACABOU|O PAPEL', w: 1.2, h: 0.5, p: [0, 0, 0], fundo: '#c49a63' }))
    const chuva = p.confete(26, 3)
    return p.fim((t, calmo) => {
      const cai = trecho(t, 1.5, 5.6), vazio = suave(trecho(t, 6, 6.8)), fim = suave(trecho(t, 8.5, 9)); if (t < 8.4) chuva(t, 0.5)
      folha.visible = t < 6; folha.position.set(Math.sin(cai * 9) * 0.35, 2.9 - cai * 1.95, 0.5); folha.rotation.set(Math.sin(cai * 14) * 0.5, 0, Math.sin(cai * 9) * 0.4)
      voce.bracoD.rotation.x = -0.4 - (1 - vazio) * 1.1 - fim * 0.7; voce.bracoE.rotation.x = -0.4 - (1 - vazio) * 1.1 - fim * 0.7; voce.cranio.rotation.y = calmo ? 0 : Math.sin(t * 2.2) * 0.6 * vazio * (1 - fim); voce.cranio.rotation.x = -0.3 * (1 - cai) + fim * 0.3
      aparece(aviso, t, 8.5, 0.3)
    })
  },
  fila() {
    const p = new Palco()
    p.por(new Montador().add(caixa(1.5, 0.42, 0.8, 0.04), MAD, [0, 0.21, -0.3]).add(caixa(1.6, 0.06, 0.9, 0.02), ESC, [0, 0.45, -0.3]).add(caixa(1.6, 0.06, 0.9, 0.02), OURO, [0, 1.92, -0.3]))
    p.objeto.add(placaMesh({ t: 'FILA (EXTINTA)', w: 1.1, h: 0.24, p: [0, 0.22, 0.105], fundo: OURO }))
    p.luz(caixa(1.46, 1.4, 0.76).translate(0, 1.19, -0.3), [0.6, 0.85, 0.95], 0.14)
    const L = [p.pessoa(gente('ultima1', '#8a5636', '#e0672f', '#2b1a12', 'pasta'), [-0.34, 0.48, -0.3], PI / 2), p.pessoa(gente('ultima2', '#d9a47c', '#5b7fae', '#d9d4cc', 'oculos'), [0.34, 0.48, -0.3], PI / 2)]; L.forEach(x => x.raiz.scale.setScalar(0.76))
    const corda = new Montador(); for (const x of [-0.95, 0.95]) corda.add(cilindro(0.09, 0.1, 0.03), ACO, [x, 0.015, 0.45]).add(cilindro(0.02, 0.02, 0.62), OURO, [x, 0.33, 0.45]).add(esfera(0.045), OURO, [x, 0.67, 0.45])
    for (let i = 0; i < 12; i++) { const k = (i + 0.5) / 12; corda.add(capsula(0.022, 0.13, 8), VERM, [-0.95 + k * 1.9, 0.62 - Math.sin(k * PI) * 0.56, 0.45], [0, 0, PI / 2 + Math.cos(k * PI) * 0.75]) }
    p.por(corda)
    const V = ['#3aa17e', '#8e4a9e', '#d8322a', '#5bb0d8'].map((c, i) => p.pessoa(gente('visita' + i, ['#c98d5c', '#7d4a30', '#e0b08a', '#8a5636'][i]!, c, ['#2b1a12', '#1d1612', '#6b5a4a', '#3a2418'][i]!, i === 2 ? 'bone' : undefined), [3, 0, -0.6 - i * 0.5], -PI / 2))
    const seta = p.grupo([0.75, 2.3, -0.2]); seta.add(placaMesh({ t: 'FILA DO MUSEU →', w: 1.5, h: 0.32, p: [0, 0, 0], fundo: VERM, cor: CREME })); seta.position.x = 0
    return p.fim((t, calmo) => {
      L.forEach((x, i) => { x.cranio.rotation.y = t > 5 && t < 6.2 ? (i ? 0.5 : -0.5) : 0; x.olhos.scale.y = t % 3.4 < 0.12 ? 0.1 : 1 }) // piscam: não são de cera
      V.forEach((x, i) => { const k = suave(trecho(t, 4.6 + i * 0.6, 6.4 + i * 0.6)), anda = k > 0 && k < 1 && !calmo ? Math.sin(t * 9 + i) : 0; x.raiz.position.set(3.4 - k * (2.25 - i * 0.34), 0, 0.35 - i * 0.42); x.raiz.visible = k > 0; x.pernaE.rotation.x = anda * 0.6; x.pernaD.rotation.x = -anda * 0.6; x.cranio.rotation.x = -0.1; x.raiz.rotation.y = -PI / 2 + k * 0.7 })
      aparece(seta, t, 8.6)
    })
  },
  dinheiro() {
    const p = new Palco(), C = '#d98a2b', m = new Montador()
    const cox = (x: number, y: number, z: number, r: number) => m.add(esfera(0.13, 12, 10), C, [x, y, z], [0, 0, r]).add(cilindro(0.008, 0.105, 0.19, 12), C, [x - Math.sin(r) * 0.14, y + Math.cos(r) * 0.14, z], [0, 0, r])
    for (let a = 0; a < 5; a++) { const n = [22, 17, 12, 8, 4][a]!, r = 1.18 - a * 0.24; for (let i = 0; i < n; i++) { const g = i / n * PI * 2 + a; cox(Math.cos(g) * r, 0.12 + a * 0.2, Math.sin(g) * r * 0.62, Math.sin(i * 5 + a) * 0.9) } }
    m.add(esfera(1, 20, 12), '#b8701f', [0, 0, 0], [0, 0, 0], [1.05, 0.95, 0.62]); p.por(m)
    const voce = p.pessoa(VOCE, [0, 0.92, 0]), cartola = new Montador().add(cilindro(0.33, 0.33, 0.03, 28), '#1f1a26', [0, 0.27, 0]).add(cilindro(0.21, 0.19, 0.32, 24), '#1f1a26', [0, 0.43, 0]).add(cilindro(0.2, 0.196, 0.06, 24), OURO, [0, 0.32, 0]); p.por(cartola, voce.cranio); voce.raiz.scale.setScalar(0.82)
    const dono = p.grupo([0, 2.62, -0.3]); dono.add(placaMesh({ t: 'PROPRIETÁRIO', w: 1.5, h: 0.32, p: [0, 0, 0], fundo: OURO }))
    const fiscal = p.pessoa(gente('fiscal', '#d9a47c', '#5b7fae', '#6b5a4a', 'oculos'), [3, 0, 0.75], -PI / 2), senha = p.grupo([0, 1.12, 0.42], fiscal.raiz); senha.add(placaMesh({ t: 'SENHA|1.000.001', w: 0.5, h: 0.3, p: [0, 0, 0] })); fiscal.raiz.scale.setScalar(0.8)
    p.objeto.scale.setScalar(0.78)
    const conf = p.confete(40)
    return p.fim((t, calmo) => {
      const triste = suave(trecho(t, 9, 9.7)), vem = suave(trecho(t, 6.2, 8.2)), anda = vem > 0 && vem < 1 && !calmo ? Math.sin(t * 9) : 0
      if (triste < 0.05) festeja(voce, t, 0, true); else { voce.bracoE.rotation.set(-0.1, 0, -0.1); voce.bracoD.rotation.set(-0.1, 0, 0.1); voce.cranio.rotation.z = 0 }
      voce.cranio.rotation.x = triste * 0.35; voce.cranio.rotation.y = suave(trecho(t, 8, 8.5)) * 0.6; aparece(dono, t, 2.4)
      fiscal.raiz.visible = vem > 0; fiscal.raiz.position.x = 3.2 - vem * 2.1; fiscal.raiz.rotation.y = -PI / 2 + vem * 1.25; fiscal.pernaE.rotation.x = anda * 0.6; fiscal.pernaD.rotation.x = -anda * 0.6; fiscal.bracoD.rotation.x = fiscal.bracoE.rotation.x = -1.15; aparece(senha, t, 8.4); conf(t)
    })
  },
  braco() {
    const p = new Palco(), est = p.grupo([0, 0.62, 0])
    p.por(new Montador().add(cilindro(0.95, 1.05, 0.16, 40), '#b8a888', [0, 0.08, 0]).add(caixa(1.15, 0.5, 0.95, 0.04), '#d9cdb0', [0, 0.38, 0]))
    p.objeto.add(placaMesh({ t: 'HOMENAGEM A:|OSVALDO', w: 0.92, h: 0.34, p: [0, 0.38, 0.482], fundo: OURO }))
    const m = new Montador().add(cilindro(0.2, 0.27, 0.75, 24), BRONZE, [0, 0.38, 0]).add(cilindro(0.29, 0.29, 0.12, 24), '#8a5420', [0, 0.1, 0]).add(esfera(0.24), BRONZE, [0, 0.9, 0], [0, 0, 0], [1.05, 0.9, 0.8])
    for (let i = 0; i < 4; i++) m.add(capsula(0.062, 0.17, 12), BRONZE, [-0.17 + i * 0.112, 0.98, 0.19], [PI / 2 - 0.35, 0, 0])
    m.add(capsula(0.065, 0.2, 12), BRONZE, [0.23, 0.95, 0.09], [0.9, 0, 0.5])
    m.add(cilindro(0.075, 0.1, 0.42, 20), '#d99a4a', [0, 1.22, 0.04]).add(esfera(0.13), '#d99a4a', [0, 1.0, 0.1]).add(caixa(0.62, 0.17, 0.42, 0.04), '#d99a4a', [0, 1.5, 0.04]).add(caixa(0.58, 0.05, 0.38), VERM, [0, 1.61, 0.04])
    const o = p.por(m, est); (o.material as MeshStandardMaterial) = new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.35 })
    const a = p.pessoa(gente('fa1', '#8a5636', '#e0672f', '#2b1a12'), [-0.98, 0, 0.45], 0.7), b = p.pessoa(gente('fa2', '#d9a47c', '#5b7fae', '#6b5a4a', 'oculos'), [0.98, 0, 0.45], -0.7), conf = p.confete()
    const pano = p.por(new Montador().add(cilindro(0.12, 0.75, 2.1, 20), VERM, [0, 1.05, 0]), est)
    return p.fim((t, calmo) => {
      const tira = suave(trecho(t, 2.4, 3.2)); pano.position.y = tira * 3; pano.visible = tira < 1; est.scale.setScalar(0.9); est.rotation.y = Math.sin(t * 0.45) * 0.35
      for (const [x, f] of [[a, 0], [b, 2]] as const) if (t > 3) festeja(x, t, f, calmo); else x.cranio.rotation.x = -0.25
      conf(t, 3)
    })
  },
  tinta() {
    const p = new Palco()
    p.por(new Montador().add(caixa(0.9, 0.62, 0.7, 0.05), CREME, [0, 0.31, 0]).add(caixa(1.0, 0.05, 0.8, 0.02), MAD, [0, 0.64, 0])); p.objeto.add(placaMesh({ t: 'DOCUMENTO VIVO', w: 0.76, h: 0.2, p: [0, 0.36, 0.352] }))
    const g = p.grupo([0, 0.66, 0]), PENA = '#8f9fb5', m = new Montador().add(esfera(0.36, 24, 18), PENA, [0, 0.52, 0], [0.35, 0, 0], [0.88, 0.95, 1.2]).add(esfera(0.24), '#a9b8c6', [0, 0.55, 0.25]).add(caixa(0.3, 0.05, 0.42, 0.02), '#6d7d95', [0, 0.42, -0.5], [0.35, 0, 0])
    for (const l of [-1, 1]) m.add(esfera(0.27), '#76869f', [l * 0.29, 0.52, -0.06], [0.4, 0, 0], [0.25, 0.8, 1.2]).add(cilindro(0.022, 0.022, 0.2, 8), '#e8804a', [l * 0.12, 0.1, 0.02]).add(caixa(0.12, 0.025, 0.17), '#e8804a', [l * 0.12, 0.012, 0.07])
    p.por(m, g)
    const cab = p.grupo([0, 0.92, 0.26], g), c = new Montador().add(cilindro(0.13, 0.19, 0.3, 18), '#4fa38a', [0, -0.08, -0.04]).add(esfera(0.18, 20, 16), PENA, [0, 0.13, 0]).add(cilindro(0.005, 0.055, 0.2, 10), '#e8b04a', [0, 0.1, 0.24], [PI / 2, 0, 0]); for (const l of [-1, 1]) c.add(esfera(0.055), OURO, [l * 0.13, 0.18, 0.1]).add(esfera(0.03), ESC, [l * 0.158, 0.185, 0.128])
    p.por(c, cab)
    const cores = ['#d8322a', '#24469c', '#2f8f4a', '#d98a12', '#8e4a9e', '#c23a77'], txt = ['DEFERIDO', 'OK', 'VÁLIDO', 'CONFERE', 'VISTO', 'POMBO'], marcas: Mesh[] = []
    for (let i = 0; i < 26; i++) { const k = marca(txt[i % 6]!, cores[i % 6]!, 0.5 + (i % 3) * 0.18), a = i * 2.4, r = 0.75 + (i % 9) * 0.21; if (i % 5 === 4) { k.position.set(((i % 10) - 4.5) * 0.45, 1.2 + (i % 3) * 0.45, -3.2) } else { k.position.set(Math.cos(a) * r * 1.1, 0.012 + i * 0.0006, Math.sin(a) * r * 0.75); k.rotation.set(-PI / 2, 0, a) } p.objeto.add(k); marcas.push(k) }
    const peito = marca('POMBO', '#d8322a', 0.36); peito.position.set(0, 0.55, 0.505); peito.rotation.x = -0.12; g.add(peito)
    return p.fim((t, calmo) => { marcas.forEach((k, i) => aparece(k, t, 0.8 + i * 0.16, 0.18)); aparece(peito, t, 5.4, 0.22); const b = t % 1.1; cab.position.z = 0.26 + (calmo ? 0 : b < 0.18 ? Math.sin(b / 0.18 * PI) * 0.09 : 0); cab.rotation.y = Math.sin(Math.floor(t * 0.9) * 2.1) * 0.55; g.position.y = 0.66 + (calmo || t < 5.4 ? 0 : Math.max(0, 0.25 - (t - 5.4)) * 0.6) })
  },
  equipe() {
    const p = new Palco(), L = [
      p.pessoa(gente('cida-protocolo', '#a8694a', '#8e4a9e', '#d9d4cc', 'oculos'), [0, 0, -0.55]), p.pessoa(gente('estagiario', '#c98d5c', '#3aa17e', '#4a2c18'), [-0.72, 0, -0.35], 0.25),
      p.pessoa(gente('estagiario2', '#8a5636', '#e0672f', '#2b1a12'), [0.72, 0, -0.35], -0.25), p.pessoa(gente('concursado', '#d9a47c', '#5b7fae', '#6b5a4a'), [1.3, 0, -0.75], -0.35), p.pessoa(gente('mutirao', '#7d4a30', OURO, '#2b1a12'), [-1.3, 0, -0.75], 0.35)]
    L.forEach((x, i) => p.por(new Montador().add(cilindro(0.004, 0.14, 0.34, 18), FESTA[i]!, [0, 0.42, 0]).add(esfera(0.045), CREME, [0, 0.6, 0]), x.cranio))
    const m = new Montador().add(caixa(1.5, 0.06, 0.6, 0.02), VERM, [0, 0.66, 0.35]).add(caixa(1.4, 0.3, 0.54), CREME, [0, 0.5, 0.35]); for (const x of [-0.65, 0.65]) m.add(caixa(0.06, 0.4, 0.5), MAD, [x, 0.2, 0.35])
    m.add(cilindro(0.3, 0.3, 0.02, 28), CREME, [0, 0.705, 0.35]); for (let i = 0; i < 14; i++) m.add(esfera(0.018, 8, 6), '#c98546', [Math.sin(i * 5) * 0.2, 0.725, 0.35 + Math.cos(i * 3) * 0.17])
    for (let i = 0; i < 4; i++) m.add(cilindro(0.04, 0.03, 0.09, 12), FESTA[i + 1]!, [i < 2 ? -0.55 + i * 0.13 : 0.32 + i * 0.09, 0.735, 0.3 + (i % 2) * 0.1])
    p.por(m); const bolo = p.por(new Montador().add(cilindro(0.24, 0.24, 0.15, 28), '#c98546', [0, 0.79, 0.35]).add(cilindro(0.25, 0.25, 0.05, 28), '#f48fb1', [0, 0.89, 0.35]))
    const faixa = p.grupo([0, 2.42, -0.9]); faixa.add(placaMesh({ t: 'FILA ZERO! (E VOCÊ?)', w: 2.5, h: 0.4, p: [0, 0, 0], fundo: OURO })); const bilhete = placaMesh({ t: 'TEM BOLO.|(TINHA)', w: 0.4, h: 0.26, p: [0, 0.86, 0.5] }); p.objeto.add(bilhete)
    const conf = p.confete(70)
    return p.fim((t, calmo) => { L.forEach((x, i) => festeja(x, t, i * 1.3, calmo)); aparece(faixa, t, 0.4); const come = suave(trecho(t, 5.5, 8)); bolo.scale.set(Math.max(0.001, 1 - come), 1, Math.max(0.001, 1 - come)); bolo.position.z = 0.35 * come; bolo.visible = come < 0.98; aparece(bilhete, t, 8.3); conf(t) })
  },
  jeitinho() {
    const p = new Palco(), x = p.pessoa(gente('jeitoso', '#b9794f', '#3a3248', '#1d1612', 'oculos'), [0, 0, 0]), cartola = p.grupo([0, 1.62, 0])
    p.por(new Montador().add(cilindro(0.38, 0.38, 0.03, 28), '#1f1a26', [0, 0, 0]).add(cilindro(0.24, 0.22, 0.36, 24), '#1f1a26', [0, 0.18, 0]).add(cilindro(0.232, 0.226, 0.07, 24), VERM, [0, 0.055, 0]), cartola)
    const arq = p.grupo([0.95, 0, -0.2]), m = new Montador().add(caixa(0.6, 1.25, 0.55, 0.04), '#7d9aa0', [0, 0.63, 0]); for (let i = 0; i < 3; i++) m.add(caixa(0.5, 0.35, 0.04, 0.02), '#a3bcb8', [0, 0.25 + i * 0.39, 0.28]).add(caixa(0.18, 0.03, 0.03), ESC, [0, 0.29 + i * 0.39, 0.31]); p.por(m, arq); arq.add(placaMesh({ t: 'A FILA', w: 0.4, h: 0.16, p: [0, 1.0, 0.305], fundo: OURO }))
    const f1 = fumaca(p, [0.95, 0.1, 0]), f2 = fumaca(p, [0, 0.1, 0.1]), que = p.grupo([0, 1.35, 0]); que.add(placaMesh({ t: 'QUE FILA?', w: 1.3, h: 0.42, p: [0, 0, 0], fundo: '#1f1a26', cor: OURO }))
    return p.fim((t, calmo) => {
      const arma = suave(trecho(t, 2.6, 3)), pisca = t > 5 && t < 5.5
      x.bracoD.rotation.x = -0.1 - arma * 1.45; x.bracoD.rotation.z = arma * 0.6; x.bracoE.rotation.x = -0.1 - suave(trecho(t, 4.6, 5)) * 0.9; x.cranio.rotation.y = Math.sin(t * 0.8) * 0.25 * (1 - arma) + arma * 0.45 - suave(trecho(t, 4.4, 4.8)) * 0.45; x.cranio.rotation.z = pisca ? 0.18 : 0; x.olhos.scale.y = pisca ? 0.15 : 1
      f1(trecho(t, 3.2, 4.3)); arq.visible = t < 3.55; arq.rotation.z = t > 2.9 && !calmo ? Math.sin(t * 50) * 0.03 : 0
      f2(trecho(t, 7.4, 8.6)); x.raiz.visible = t < 7.8; const c = trecho(t, 7.9, 8.5); cartola.position.y = 1.62 - c * c * 1.6; cartola.rotation.y = c * 5; aparece(que, t, 9)
    })
  },
  cafe() {
    const p = new Palco(), voce = p.pessoa(VOCE, [-0.35, 0.16, 0], 0.2, true)
    const m = new Montador().add(caixa(1.05, 0.38, 0.85, 0.12), '#c9584a', [-0.35, 0.3, 0.05]).add(caixa(1.05, 0.95, 0.28, 0.12), '#c9584a', [-0.35, 0.65, -0.4], [-0.12, 0, 0]); for (const x of [-0.9, 0.2]) m.add(caixa(0.22, 0.6, 0.85, 0.09), '#b34a3d', [x, 0.42, 0.05])
    for (const l of [-0.13, 0.13]) m.add(capsula(0.1, 0.45, 12), '#34507a', [-0.35 + l, 0.6, 0.38], [PI / 2, 0, 0]).add(capsula(0.085, 0.4, 12), '#34507a', [-0.35 + l, 0.32, 0.66]).add(caixa(0.16, 0.1, 0.3, 0.04), '#e8b04a', [-0.35 + l, 0.06, 0.74])
    p.por(m); p.por(new Montador().add(caixa(0.4, 0.07, 0.05, 0.02), ESC, [0, 0.04, 0.25]).add(caixa(0.17, 0.13, 0.05, 0.03), ESC, [-0.1, 0.02, 0.26]).add(caixa(0.17, 0.13, 0.05, 0.03), ESC, [0.1, 0.02, 0.26]), voce.cranio)
    const caneca = p.grupo([0.95, 0, 0.1]); p.por(new Montador().add(cilindro(0.42, 0.36, 0.85, 32), CREME, [0, 0.43, 0]).add(cilindro(0.37, 0.37, 0.02, 32), '#5a3018', [0, 0.85, 0]).add(toro(0.42, 0.045, PI * 2, 32), CREME, [0, 0.85, 0], [PI / 2, 0, 0]).add(toro(0.22, 0.06, PI, 20), CREME, [0.4, 0.45, 0], [0, 0, -PI / 2]), caneca); caneca.add(placaMesh({ t: 'JÁ VOLTO', w: 0.5, h: 0.2, p: [0, 0.45, 0.425] }))
    const vapor = Array.from({ length: 6 }, (_, i) => { const o = p.luz(esfera(0.12, 12, 9), [1, 0.97, 0.9], 0.35, caneca); o.userData.f = i / 6; return o })
    const mato = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI * 2, g = p.grupo([-0.35 + Math.cos(a) * 0.92, 0, Math.sin(a) * 0.72]); const f = new Montador(); for (let k = 0; k < 3; k++) f.add(esfera(0.1, 10, 8), k % 2 ? '#5fae72' : '#4f8f4a', [Math.sin(k * 2.1 + i) * 0.07, 0.12 + k * 0.13, 0], [0, 0, k - 1], [0.5, 1.5, 0.4]); if (i % 3 === 0) f.add(esfera(0.05), FESTA[i % 6]!, [0, 0.52, 0]); p.por(f, g); return g })
    const ano = [0, 1, 2, 3, 4, 5, 6].map(i => { const q = placaMesh({ t: i ? `SEXTA, 17H|${i} ANO${i > 1 ? 'S' : ''} DEPOIS` : 'SEXTA|16H59', w: 1.35, h: 0.5, p: [0, 1.95, -0.7], fundo: i === 6 ? OURO : CREME }); p.objeto.add(q); return q })
    return p.fim((t, calmo) => { const n = Math.min(6, Math.max(0, Math.floor((t - 5) / 0.45) + 1)), g = suave(trecho(t, 5, 8)); ano.forEach((o, i) => { o.visible = i === (t < 5 ? 0 : n) }); mato.forEach((o, i) => o.scale.setScalar(Math.max(0.001, g * (0.8 + (i % 4) * 0.3)))); voce.bracoD.rotation.x = -1.2 + Math.sin(t * 1.4) * 0.12; voce.bracoE.rotation.x = -0.9; voce.cranio.rotation.x = -0.12 + Math.sin(t * 1.2) * 0.04
      vapor.forEach(o => { const k = (t * 0.35 + (o.userData.f as number)) % 1; o.position.set(calmo ? 0 : Math.sin(k * 7) * 0.09, 0.95 + k * 0.85, 0); o.scale.setScalar(0.5 + k); (o.material as MeshBasicMaterial).opacity = (1 - k) * 0.35 }) })
  },
  sistema() {
    const p = new Palco(), pc = p.grupo(), BEGE = '#d9c9a0'
    p.por(new Montador().add(caixa(1.5, 0.3, 1.0, 0.05), BEGE, [0, 0.2, 0]).add(caixa(0.5, 0.05, 0.03), ESC, [0.35, 0.22, 0.505]).add(caixa(1.4, 1.1, 0.95, 0.1), BEGE, [0, 0.95, 0]).add(caixa(1.14, 0.8, 0.05, 0.03), ESC, [0, 0.99, 0.465]).add(cilindro(0.012, 0.012, 0.5, 8), ACO, [-0.3, 1.72, 0], [0, 0, 0.35]).add(cilindro(0.012, 0.012, 0.5, 8), ACO, [0.3, 1.72, 0], [0, 0, -0.35]).add(esfera(0.05), VERM, [-0.385, 1.95, 0]).add(esfera(0.05), VERM, [0.385, 1.95, 0]), pc)
    const tela = p.luz(new PlaneGeometry(1.06, 0.72).translate(0, 0.99, 0.495), [0.02, 0.12, 0.07], 1, pc), olhos = p.grupo([0, 1.08, 0.505], pc); for (const l of [-1, 1]) p.luz(caixa(0.13, 0.17, 0.004).translate(l * 0.24, 0, 0), [0.35, 1.7, 0.7], 1, olhos)
    const boca = p.luz(caixa(0.4, 0.05, 0.004).translate(0, 0.8, 0.506), [0.35, 1.7, 0.7], 1, pc), bracos = [-1, 1].map(l => { const g = p.grupo([l * 0.72, 0.95, 0.1], pc); p.por(new Montador().add(capsula(0.05, 0.42, 10), ACO, [l * 0.1, -0.28, 0], [0, 0, l * 0.3]).add(esfera(0.1), VERM, [l * 0.19, -0.56, 0]), g); return g })
    const coroa = p.grupo([0, 1.52, 0], pc), k = new Montador().add(cilindro(0.3, 0.28, 0.14, 24), OURO); for (let i = 0; i < 6; i++) k.add(cilindro(0.004, 0.07, 0.17, 8), OURO, [Math.cos(i * PI / 3) * 0.25, 0.14, Math.sin(i * PI / 3) * 0.25]); p.por(k, coroa)
    const voce = p.pessoa(VOCE, [-1.0, 0, 0.75], PI - 0.95), senha = p.grupo([0.98, 0.55, 0.85]); senha.add(placaMesh({ t: 'SENHA|0000001', w: 0.72, h: 0.42, p: [0, 0, 0], fundo: '#123524', cor: '#8dffa6' }))
    voce.raiz.scale.setScalar(0.8); void tela
    return p.fim((t, calmo) => { const pisca = t % 3 < 0.12 || t > 8.7; boca.visible = t < 8.7; olhos.scale.y = pisca ? 0.1 : 1; olhos.position.x = Math.sin(t * 0.7) * 0.08; boca.scale.set(t < 9 && Math.sin(t * 13) > 0 ? 0.6 : 1, 1, 1); pc.position.y = calmo ? 0 : Math.abs(Math.sin(t * 2)) * 0.03; aparece(coroa, t, 4.6); bracos[1]!.rotation.z = t > 4 ? -0.2 : 0; bracos[0]!.rotation.x = -suave(trecho(t, 7, 7.6)) * 1.4; bracos[1]!.rotation.x = -suave(trecho(t, 4, 4.4)) * 2.6; aparece(senha, t, 6.2); voce.cranio.rotation.x = -0.25; voce.bracoD.rotation.x = -0.1 - suave(trecho(t, 6.2, 6.8)) * 1.1 })
  },
  expediente() {
    const p = new Palco(), voce = p.pessoa(VOCE, [-0.62, 0, 0.1], 0.75)
    const mala = p.grupo([-1.15, 0, 0.35]); p.por(new Montador().add(caixa(0.46, 0.34, 0.16, 0.04), '#7d4a27', [0, 0.19, 0]).add(toro(0.08, 0.018, PI, 16), ESC, [0, 0.36, 0]), mala)
    const poste = p.grupo([0.55, 0, -0.1]); poste.rotation.y = -0.2
    p.por(new Montador().add(caixa(0.7, 0.08, 0.5, 0.02), ESC, [0, 0.04, 0]).add(cilindro(0.07, 0.07, 0.85, 14), ACO, [0, 0.45, 0]).add(caixa(0.95, 0.95, 0.4, 0.08), '#7d9aa0', [0, 1.3, 0]).add(caixa(0.3, 0.06, 0.1, 0.02), ESC, [0.2, 0.93, 0.2]).add(cilindro(0.27, 0.27, 0.05, 32).rotateX(PI / 2), CREME, [0, 1.5, 0.2]).add(caixa(0.022, 0.2, 0.012), ESC, [0, 1.58, 0.235]).add(caixa(0.022, 0.14, 0.012), ESC, [0.035, 1.445, 0.235], [0, 0, 0.52]), poste)
    poste.add(placaMesh({ t: 'PONTO', w: 0.5, h: 0.15, p: [0, 1.87, 0.06], fundo: OURO }))
    const leitor = [[0.35, 1.6, 0.6], [1.9, 0.2, 0.15]].map(c => p.luz(caixa(0.2, 0.2, 0.01).translate(-0.24, 1.05, 0.21), c as [number, number, number], 1, poste))
    const cartoes = Array.from({ length: 9 }, (_, i) => { const o = p.por(new Montador().add(caixa(0.2, 0.3, 0.008), i % 3 ? CREME : OURO).add(caixa(0.13, 0.022, 0.01), VERM, [0, 0.07, 0.002]), p.objeto, false); o.userData.f = i; return o })
    const nega = p.grupo([0.55, 1.98, 0.2]); nega.add(placaMesh({ t: 'DIGITAL NÃO|RECONHECIDA', w: 1.25, h: 0.42, p: [0, 0, 0], fundo: VERM, cor: CREME }))
    const falta = p.grupo([-0.75, 2.05, 0.1]); falta.add(placaMesh({ t: 'FALTAS:|4.015 DIAS', w: 0.95, h: 0.42, p: [0, 0, 0] }))
    return p.fim((t, calmo) => {
      const poe = suave(trecho(t, 3.4, 3.9)) * (1 - suave(trecho(t, 8.7, 9.2))), nao = t > 5.6
      voce.bracoD.rotation.x = -1.45 * poe; voce.bracoD.rotation.z = 0.15 * poe; voce.cranio.rotation.x = suave(trecho(t, 8.7, 9.3)) * 0.45; voce.cranio.rotation.z = nao && t < 8.6 ? 0.16 : 0
      leitor[0]!.visible = !nao; leitor[1]!.visible = nao; poste.rotation.z = nao && t < 6.3 && !calmo ? Math.sin(t * 45) * 0.018 : 0
      aparece(nega, t, 5.7); aparece(falta, t, 8.5)
      cartoes.forEach(o => { const f = o.userData.f as number, k = suave(trecho(t, 6.2 + f * 0.2, 7 + f * 0.2)); o.visible = k > 0; o.position.set(0.75 + Math.sin(f * 2.4) * 0.5 * k, 0.93 * (1 - k * k) + 0.012 + f * 0.004, 0.15 + k * (0.45 + Math.cos(f * 2.4) * 0.22)); o.rotation.set(-PI / 2 * k, 0, f * 1.3 * k) })
    })
  },
  caramelo() {
    const p = new Palco(), c = cachorro(p, true)
    p.por(new Montador().add(caixa(1.05, 0.7, 0.8, 0.05), MAD, [0, 0.35, 0]).add(caixa(1.2, 0.07, 0.95, 0.03), '#7d4a27', [0, 0.72, 0]).add(cilindro(0.02, 0.02, 0.22, 8), ACO, [0.36, 0.86, 0.36], [0.25, 0, 0]).add(esfera(0.055), ESC, [0.36, 0.98, 0.39]))
    p.objeto.add(placaMesh({ t: 'PRESIDÊNCIA|DO GUICHÊ', w: 0.8, h: 0.4, p: [0, 0.37, 0.405], fundo: OURO })); c.g.position.y = 0.75
    const pata = marca('DEFERIDO', '#2f8f4a', 1.05); pata.position.set(0.82, 2.05, -0.7); p.objeto.add(pata)
    const a = p.pessoa(gente('seg1', '#7d4a30', '#33363d', '#1d1612', 'oculos'), [-1.05, 0, -0.1], 0.2), b = p.pessoa(gente('seg2', '#d9a47c', '#33363d', '#6b5a4a', 'oculos'), [1.05, 0, -0.1], -0.2), conf = p.confete()
    return p.fim((t, calmo) => { const late = t > 9 && t < 10.2; c.rabo.rotation.z = Math.sin(t * 16) * 0.7; c.cab.rotation.set(late ? -0.25 + Math.sin(t * 20) * 0.12 : 0, Math.sin(t * 0.8) * 0.3, Math.sin(t * 1.1) * 0.14); c.g.position.y = 0.75 + (late && !calmo ? Math.abs(Math.sin(t * 10)) * 0.08 : 0); const s = suave(trecho(t, 2.5, 3)); for (const x of [a, b]) { x.bracoD.rotation.set(-2.5 * s, 0, 0.12 * s); x.cranio.rotation.x = -0.1 } aparece(pata, t, 9.2, 0.25); conf(t, 5) })
  },
  tudo() {
    const p = new Palco(), b = p.grupo([0, 1.25, -0.4]), nucleo = p.luz(esfera(0.55, 32, 24), [0, 0, 0], 1, b)
    const ceu = p.luz(esfera(3.1, 32, 20), [0.012, 0.01, 0.04], 1); ceu.position.set(0, 1, 0.2); (ceu.material as MeshBasicMaterial).side = BackSide // no celular em pé a câmera fica fora da esfera
    const aneis = [[0.8, 0.1, 2.4, 1.1, 0.3], [1.02, 0.07, 1.9, 0.5, 0.9], [1.24, 0.045, 0.7, 0.6, 1.9]].map(([r, e, x, y, z], i) => { const o = p.luz(toro(r!, e!, PI * 2, 48), [x!, y!, z!], 1, b); o.rotation.x = PI / 2 - 0.3 + i * 0.05; o.scale.z = 0.35; return o })
    const est = Array.from({ length: 50 }, (_, i) => { const o = p.luz(esfera(0.014 + (i % 3) * 0.006, 6, 5), [1.4, 1.3, 1.1]); o.position.set(Math.sin(i * 12.9) * 2.1, 0.1 + ((i * 0.618) % 1) * 2.7, -1.5 - (i % 4) * 0.15); return o })
    const papeis = Array.from({ length: 34 }, (_, i) => { const m = new Montador().add(caixa(0.17, 0.23, 0.008), i % 6 ? CREME : OURO).add(caixa(0.1, 0.02, 0.01), i % 2 ? VERM : AZUL, [0, 0.04, 0.002]), o = p.por(m, b, false); o.userData.f = (i * 0.618) % 1; return o })
    const g = p.grupo([0, 0.08, 0.75]); p.por(new Montador().add(caixa(1.2, 0.5, 0.35, 0.03), MAD, [0, 0.25, 0]).add(caixa(1.32, 0.05, 0.45, 0.02), '#7d4a27', [0, 0.52, 0]), g); g.add(placaMesh({ t: 'RETIRE UMA SENHA', w: 1.06, h: 0.26, p: [0, 0.27, 0.18], fundo: OURO }))
    return p.fim((t, calmo) => { nucleo.scale.setScalar(1 + Math.sin(t * 2) * 0.03); aneis.forEach((o, i) => { o.rotation.z = calmo ? 0 : t * (0.5 - i * 0.12); o.rotation.y = Math.sin(t * 0.3 + i) * 0.12 }); void est
      papeis.forEach(o => { const f = o.userData.f as number, k = (t * (calmo ? 0.03 : 0.11) + f) % 1, r = 2.2 * (1 - k) ** 0.7 + 0.35, a = f * 40 + k * 9; o.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.45 + (1 - k) * Math.sin(f * 30) * 0.5, Math.sin(a) * 0.6 + 0.2); o.rotation.set(a, t + f * 5, a * 0.5); o.scale.setScalar(Math.min(1, (1 - k) * 3)) })
      aparece(g, t, 5.9); if (t > 6.5 && !calmo) g.position.y = 0.08 + Math.sin(t * 1.5) * 0.03 })
  },
}
export const criarCena = (id: string) => (CENAS[id] ?? CENAS.padrao!)()
