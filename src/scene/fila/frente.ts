import { BatchedMesh, CircleGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Object3D } from 'three'
import type { BufferGeometry } from 'three'
import { VISITORS } from '../../content/visitors.ts'
import type { Quality, Visitor } from '../../game/types.ts'
import { CHAO, Montador, aprox, caixa, liberarTudo, toro } from './geo.ts'
import type { Peca } from './geo.ts'
import { entrada } from '../../game/abertura.ts'
import { DETALHADOS, lugar } from './caminho.ts'
import type { Ponto } from './caminho.ts'
import { montar } from './visitante.ts'
import type { Pose } from './visitante.ts'
import { NA_CABECA, malhaAcessorio, tem } from './acessorios.ts'
import { texHalo } from './texturas.ts'

const SAINDO = 6, ATORES = DETALHADOS + SAINDO, GIRO = 0.3, PI = Math.PI
const PARTES = ['tronco', 'pernaE', 'pernaD', 'bracoE', 'bracoD', 'cabeca', 'olhos', 'sobr', 'boca', 'prop', 'papel'] as const
type Parte = typeof PARTES[number]
/** Ids de geometria dentro do BatchedMesh, por visitante. */
interface Molde { ids: Record<Exclude<Parte, 'boca' | 'papel' | 'prop'>, number>; prop: number; pose: Pose }

interface Ator {
  raiz: Object3D; corpo: Object3D; cranio: Object3D; no: Record<Parte, Object3D>; inst: Record<Parte, number>
  modo: 'livre' | 'fila' | 'saindo'; visita: Visitor; proxima: Visitor | null; temProp: boolean; pose: Pose; revelar: boolean
  giro: number; p: number; x: number; z: number; rumo: number; passo: number; andar: number
  idade: number; reacao: Quality; vel: number; fase: number; pisca: number; humor: number
}

export interface Frente extends Peca {
  carimbar(q: Quality, ocupado: boolean): void; chegar(v: Visitor, ocupado: boolean): void; onda(): void; vestir(l: Record<string, number>): void
  /** chefe: ele está ali agora; ocupado: guichê ainda dele, inclusive na saída. */
  atualizar(dt: number, t: number, calmo: boolean, recuo: number, corredor: number, carga: number, chefe: boolean, ocupado: boolean, /** relógio do prólogo */ abertura?: number): void
}
export function criarFrente(primeiro: Visitor): Frente {
  const g = new Group(); g.name = 'frente'
  // todos os visitantes detalhados saem num único draw call
  const todos = VISITORS.some(v => v.id === primeiro.id) ? VISITORS : [...VISITORS, primeiro]
  const geoPapel = new Montador().add(caixa(0.25, 0.34, 0.008), '#fffaf0').add(caixa(0.17, 0.02, 0.004), '#8b7a63', [0, 0.11, 0.006]).add(caixa(0.17, 0.012, 0.004), '#b9ab93', [0, 0.06, 0.006]).add(caixa(0.17, 0.012, 0.004), '#b9ab93', [0, 0.03, 0.006]).add(caixa(0.11, 0.06, 0.004), '#d8322a', [0.03, -0.08, 0.006], [0, 0, 0.2]).fim()
  const geoBoca = new Montador().add(toro(0.066, 0.013, PI, 18), '#7a2a22', [0, 0.02, 0], [0, 0, PI], [1, 0.75, 1]).fim()
  const corpos = todos.map(montar), geos: BufferGeometry[] = [geoPapel, geoBoca]
  for (const c of corpos) { geos.push(c.tronco, c.perna, c.braco, c.cabeca, c.olhos, c.sobr); if (c.prop) geos.push(c.prop) }
  let nv = 0, ni = 0
  for (const x of geos) { nv += x.getAttribute('position').count; ni += x.index!.count }
  const lote = new BatchedMesh(ATORES * PARTES.length, nv, ni, new MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }))
  lote.sortObjects = false; lote.perObjectFrustumCulled = false; lote.frustumCulled = false; lote.castShadow = lote.receiveShadow = true; g.add(lote)
  const idPapel = lote.addGeometry(geoPapel), idBoca = lote.addGeometry(geoBoca), moldes = new Map<string, Molde>()
  corpos.forEach((c, i) => {
    const perna = lote.addGeometry(c.perna), braco = lote.addGeometry(c.braco)
    moldes.set(todos[i]!.id, { ids: { tronco: lote.addGeometry(c.tronco), pernaE: perna, pernaD: perna, bracoE: braco, bracoD: braco, cabeca: lote.addGeometry(c.cabeca), olhos: lote.addGeometry(c.olhos), sobr: lote.addGeometry(c.sobr) }, prop: c.prop ? lote.addGeometry(c.prop) : -1, pose: c.pose })
  })
  for (const x of geos) x.dispose()
  const sombras = new InstancedMesh(new CircleGeometry(0.46, 18).rotateX(-PI / 2), new MeshBasicMaterial({ map: texHalo(), color: '#2b1a0c', transparent: true, opacity: 0.55, depthWrite: false }), ATORES)
  sombras.frustumCulled = false; g.add(sombras)
  const ms = sombras.instanceMatrix.array

  const chapeus = NA_CABECA.map(a => malhaAcessorio(a, ATORES)), desce = new Matrix4().makeTranslation(0, -1.38, 0), mc = new Matrix4()
  let donos: InstancedMesh[] = []
  for (const c of chapeus) g.add(c)

  const aplicar = (a: Ator, v: Visitor) => {
    const m = moldes.get(v.id) ?? moldes.get(primeiro.id)!
    a.visita = v; a.pose = m.pose; a.temProp = m.prop >= 0
    for (const k in m.ids) { const p = k as keyof Molde['ids']; lote.setGeometryIdAt(a.inst[p], m.ids[p]) }
    if (a.temProp) lote.setGeometryIdAt(a.inst.prop, m.prop)
  }
  const mostrar = (a: Ator, sim: boolean) => { for (const p of PARTES) lote.setVisibleAt(a.inst[p], sim && (p !== 'prop' || a.temProp)) }
  const criar = (i: number): Ator => {
    const raiz = new Object3D(), corpo = new Object3D(), cranio = new Object3D(), no = {} as Record<Parte, Object3D>, inst = {} as Record<Parte, number>
    raiz.position.y = CHAO; raiz.add(corpo); corpo.add(cranio); cranio.position.y = 1.4
    const por = (p: Parte, pai: Object3D, x: number, y: number, z: number, id = idPapel) => { const o = no[p] = new Object3D(); o.position.set(x, y, z); pai.add(o); inst[p] = lote.addInstance(id) }
    por('tronco', corpo, 0, 0, 0); por('prop', corpo, 0, 0, 0)
    por('pernaE', corpo, -0.115, 0.52, 0); por('pernaD', corpo, 0.115, 0.52, 0); por('bracoE', corpo, -0.29, 1.03, 0); por('bracoD', corpo, 0.29, 1.03, 0)
    por('cabeca', cranio, 0, 0, 0); por('olhos', cranio, 0, 0.035, 0); por('sobr', cranio, 0, 0.135, 0.232); por('boca', cranio, 0, -0.115, 0.23, idBoca)
    por('papel', no.bracoD, 0, -0.56, 0.06); no.papel.rotation.x = PI / 2
    const a: Ator = { raiz, corpo, cranio, no, inst, modo: 'livre', visita: primeiro, proxima: null, temProp: false, pose: 'solto', revelar: false, giro: 1, p: 0, x: 0, z: 0, rumo: 0, passo: 0, andar: 0, idade: 0, reacao: 'ok', vel: 0, fase: i * 1.73, pisca: 1 + (i * 1.37) % 3, humor: 0.4 }
    mostrar(a, false)
    return a
  }
  const atores = Array.from({ length: ATORES }, (_, i) => criar(i)), pt: Ponto = { x: 0, z: 0, rumo: 0 }, fila: Ator[] = []
  let proximoIdx = Math.max(0, VISITORS.findIndex(v => v.id === primeiro.id)) + 1, frente: Ator | null = null, susto = 0, onda = -99, adianta = 0, recuoAtual = 0, corredorAtual = 0

  const pegar = (): Ator => {
    let velho = atores[0]!, idade = -1
    for (const a of atores) { if (a.modo === 'livre') return a; if (a.modo === 'saindo' && a.idade > idade) { velho = a; idade = a.idade } }
    return velho // todos ocupados: recicla quem saiu há mais tempo
  }
  const entrar = (v: Visitor, p: number) => {
    const a = pegar(); aplicar(a, v); a.modo = 'fila'; a.p = p; a.proxima = null; a.giro = 1; a.humor = 0.35; a.andar = 0; a.idade = 0
    lugar(p + recuoAtual, corredorAtual, pt); a.x = pt.x; a.z = pt.z; a.rumo = pt.rumo * 0.75; mostrar(a, false); a.revelar = true // só aparece com a matriz pronta
    return a
  }
  const daVez = () => VISITORS[proximoIdx++ % VISITORS.length] ?? primeiro
  /** Troca de identidade no meio de uma pirueta, para quem chega ser sempre o doc.visitor. */
  const virar = (a: Ator, v: Visitor) => {
    if (a.visita.id === v.id) { a.proxima = null; return }
    a.proxima = v; if (a.giro >= 0.5) a.giro = 0
  }
  frente = entrar(primeiro, 0)
  for (let i = 1; i < DETALHADOS; i++) fila.push(entrar(daVez(), i))

  return {
    objeto: g,
    onda() { onda = 0 },
    vestir(l) { donos = chapeus.filter((c, i) => { c.instanceMatrix.array.fill(0); c.instanceMatrix.needsUpdate = true; return c.visible = tem(l, NA_CABECA[i]!) }) },
    carimbar(q, ocupado) {
      susto = 1
      if (ocupado || !frente) return
      const a = frente; frente = null; adianta = 0.4
      if (a.proxima) { aplicar(a, a.proxima); a.proxima = null; mostrar(a, false); a.revelar = true }
      for (const o of atores) if (o.modo === 'saindo') o.vel += 1.2 // abre caminho quando a fila voa
      a.giro = 1; a.modo = 'saindo'; a.idade = 0; a.reacao = q; a.vel = 0.5
    },
    chegar(v, ocupado) {
      if (ocupado) return // a vez espera o chefão sair
      if (!frente) { frente = fila.shift() ?? entrar(v, 1); fila.push(entrar(daVez(), DETALHADOS)) }
      adianta = 0; virar(frente, v)
    },
    atualizar(dt, t, calmo, recuo, corredor, carga, chefe, ocupado, abertura = 99) {
      const amp = calmo ? 0.3 : 1
      recuoAtual = recuo; corredorAtual = corredor
      susto = Math.max(0, susto - dt * 4)
      if (onda > -50) { onda += dt * 9; if (onda > 22) onda = -99 }
      for (let i = 0; i < ATORES; i++) {
        const a = atores[i]!, no = a.no, s16 = i * 16
        for (const d of donos) d.instanceMatrix.array[s16 + 15] = d.instanceMatrix.array[s16] = d.instanceMatrix.array[s16 + 5] = d.instanceMatrix.array[s16 + 10] = 0
        if (a.modo === 'livre') { ms[s16] = ms[s16 + 5] = ms[s16 + 10] = 0; continue }
        const naFila = a.modo === 'fila', eFrente = a === frente, ax = a.x, az = a.z, f = a.fase
        let pulo = 0, olharY = 0, olharX = 0, curva = 0, achata = 0, humor = 0.3, sobe = 0, bE = 0.06, bD = 0.06, abre = 0.12, rumo: number, idx = 0
        a.idade += dt

        if (naFila) {
          idx = eFrente ? 0 : fila.indexOf(a) + 1
          a.p = aprox(a.p, idx === 0 ? 0 : idx - adianta, 8, dt)
          lugar(a.p + recuo, corredor, pt); a.x = pt.x; a.z = pt.z
          const k = entrada(idx, abertura)
          if (k <= 0) { mostrar(a, false); a.revelar = true; ms[s16] = ms[s16 + 5] = ms[s16 + 10] = 0; a.x = 0; a.z = -11; a.rumo = 0; continue }
          if (k < 1) { const s = 1 - (1 - k) ** 1.6, x0 = Math.sin(f) * 0.6; a.x = x0 + (pt.x - x0) * s; a.z = -11 + (pt.z + 11) * s; pt.rumo = Math.atan2(pt.x - x0, pt.z + 11) }
          const perto = Math.max(0, 1 - a.p - recuo) // no guichê, vira de frente para nós
          rumo = k < 1 ? pt.rumo : pt.rumo * (1 - perto) * 0.75 + perto * 0.16
          olharY = Math.sin(t * 0.6 + f * 2) * 0.22 * amp; curva = Math.sin(t * 0.9 + f) * 0.025 * amp
          if (eFrente && !ocupado) { const k = Math.min(1, carga); olharX = 0.12 - k * 0.26; sobe = k * 0.02; humor = 0.35 + 0.3 * k; curva += k * 0.02 }
          if (chefe) { humor = -0.6; sobe = 0.025; olharY += 0.35; achata = 0.03 + Math.sin(t * 24 + f) * 0.006 * (calmo ? 0 : 1) } // tremendo de medo
        } else {
          const k = a.idade
          a.vel += dt * 3.2; a.x += Math.min(a.vel, 6) * dt; a.z = aprox(a.z, -1.78, 3, dt); rumo = 1.35 * Math.min(1, k * 3.2); bD = -1.9
          if (a.reacao === 'perfeito') { pulo = k < 0.75 ? Math.abs(Math.sin(k / 0.375 * PI)) * 0.17 * amp : 0; bD = -2.75 + Math.sin(k * 16) * 0.25 * amp; if (a.pose === 'solto') bE = -2.5; humor = 1; sobe = 0.03; abre = 0.35 }
          else if (a.reacao === 'falhou') { olharY = Math.sin(k * 17) * 0.55 * Math.max(0, 1 - k / 1.1) * (calmo ? 0.5 : 1); olharX = 0.22; humor = -1; bD = -0.7; achata = 0.05; sobe = -0.015 }
          else if (a.reacao === 'torto') { const s = Math.max(0, 1 - k / 0.5); achata = s * 0.16 * amp; curva = s * 0.12 * amp; olharX = -s * 0.3 * amp; humor = k < 0.6 ? -0.5 : 0.15; sobe = 0.035 * Math.min(1, s * 2); bD = -1.2; olharY = 0.4 * (1 - s) }
          else { humor = 0.7; olharX = 0.15 }
          if (a.x > 3.75) { a.modo = 'livre'; a.revelar = false; mostrar(a, false); ms[s16] = ms[s16 + 5] = ms[s16 + 10] = 0; continue }
        }

        // passos a partir da velocidade real
        const v = Math.hypot(a.x - ax, a.z - az) / Math.max(dt, 1e-4)
        a.andar = aprox(a.andar, Math.min(1, v / 0.9), 14, dt); a.passo += Math.min(v, 5) * dt * 5.2 + dt * a.andar * 2
        const ps = Math.sin(a.passo) * a.andar
        pulo += Math.abs(Math.cos(a.passo)) * 0.035 * a.andar * amp
        if (naFila) {
          pulo += Math.sin(susto * PI) * (eFrente ? 0.02 : 0.035) * amp
          const o = onda - idx; if (o > 0 && o < 3) { const w = Math.sin(o / 3 * PI); pulo += w * 0.16 * amp; bD = bE = -2.6 * w; humor = 1 }
        }

        // braços conforme o que carrega
        if (a.pose === 'carrega') { bE = -1.12; if (naFila) bD = -1.12; abre = -0.18 }
        else if (a.pose === 'abraca') { bE = -1; if (naFila) bD = -1.05; abre = -0.42 }
        else if (a.pose === 'ombro') { bE = -0.5; abre = 0.3 }
        const comPapel = !naFila || (!eFrente && (a.pose === 'solto' || a.pose === 'ombro'))
        if (comPapel && naFila && bD > -0.5) bD = -0.85
        no.papel.scale.setScalar(comPapel ? 1 : 0.0001)
        no.bracoE.rotation.x = aprox(no.bracoE.rotation.x, bE + ps * (a.pose === 'solto' ? 0.5 : 0.05), 14, dt); no.bracoD.rotation.x = aprox(no.bracoD.rotation.x, bD - ps * 0.12, 14, dt)
        no.bracoE.rotation.z = aprox(no.bracoE.rotation.z, -abre, 12, dt); no.bracoD.rotation.z = aprox(no.bracoD.rotation.z, a.pose === 'ombro' ? 0.12 : abre, 12, dt)
        no.papel.rotation.x = -0.25 - no.bracoD.rotation.x // o papel fica de frente, qualquer que seja o braço
        no.pernaE.rotation.x = ps * 0.6; no.pernaD.rotation.x = -ps * 0.6

        let voltas = 0
        if (a.giro < 1) {
          a.giro = Math.min(1, a.giro + dt / GIRO)
          if (a.giro >= 0.5 && a.proxima) { aplicar(a, a.proxima); a.proxima = null; mostrar(a, true) }
          voltas = a.giro * a.giro * (3 - 2 * a.giro) * PI * 2; achata += Math.sin(a.giro * PI) * 0.12; pulo += Math.sin(a.giro * PI) * 0.07 * amp
        }
        a.rumo = aprox(a.rumo, rumo, 10, dt)

        const resp = Math.sin(t * 2.1 + f) * 0.012 * amp, sy = 1 + resp - achata + Math.min(0.08, pulo * 0.35), sx = 1 - resp * 0.5 + achata * 0.55 - Math.min(0.04, pulo * 0.18)
        a.raiz.position.x = a.x; a.raiz.position.z = a.z; a.raiz.rotation.y = a.rumo + voltas
        a.corpo.position.y = pulo; a.corpo.scale.set(sx, sy, sx); a.corpo.rotation.set(naFila ? a.andar * 0.06 : 0.08, 0, curva + ps * 0.035)
        a.cranio.rotation.set(aprox(a.cranio.rotation.x, olharX, 11, dt), aprox(a.cranio.rotation.y, olharY, naFila ? 9 : 30, dt), Math.sin(t * 1.1 + f * 1.4) * 0.04 * amp - ps * 0.03)

        // rosto
        a.pisca -= dt; if (a.pisca < -0.13) a.pisca = 1.6 + ((f * 7.3 + t * 3.1) % 1) * 3.2
        const aperta = !naFila && a.reacao === 'torto' && a.idade < 0.35
        no.olhos.scale.y = a.pisca < 0 || aperta ? 0.1 : chefe && naFila ? 1.15 : 1
        no.sobr.position.y = aprox(no.sobr.position.y, 0.135 + sobe, 14, dt)
        a.humor = aprox(a.humor, humor, 10, dt)
        no.boca.scale.y = Math.max(0.08, Math.abs(a.humor)); no.boca.rotation.z = a.humor < 0 ? PI : 0

        a.raiz.updateMatrixWorld(true)
        for (let k = 0; k < PARTES.length; k++) { const p = PARTES[k]!; if (p !== 'prop' || a.temProp) lote.setMatrixAt(a.inst[p], no[p].matrixWorld) }
        if (a.revelar) { a.revelar = false; mostrar(a, true) }
        // cada visitante tem sempre o mesmo gosto para chapéu
        const gosto = Math.max(0, VISITORS.indexOf(a.visita)) % (donos.length + 1)
        if (donos[gosto]) mc.multiplyMatrices(a.cranio.matrixWorld, desce).toArray(donos[gosto]!.instanceMatrix.array, s16)
        const e = 1 - pulo * 1.6
        ms[s16] = e; ms[s16 + 5] = 1; ms[s16 + 10] = e; ms[s16 + 12] = a.x; ms[s16 + 13] = CHAO + 0.008; ms[s16 + 14] = a.z; ms[s16 + 15] = 1
      }
      for (const d of donos) d.instanceMatrix.needsUpdate = true
      sombras.instanceMatrix.needsUpdate = true
    },
    liberar() { liberarTudo(g) },
  }
}
