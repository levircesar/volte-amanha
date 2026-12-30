import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three'
import type { Object3D } from 'three'
import { useGame } from '../../game/engine.ts'
import { emit, on } from '../../game/bus.ts'
import type { Upgrade, Visitor } from '../../game/types.ts'
import { G, backOut, clamp, lerp, mat as cor, useWide } from '../kit.tsx'
import { CHAO, Montador, aprox, caixa, cilindro, liberarTudo } from '../fila/geo.ts'
import type { V3 } from '../fila/geo.ts'
import { tela } from '../fila/texturas.ts'
import { fx } from '../fx.tsx'
import { espiada } from '../olhar.ts'
import { ITENS, moveis, pilhaDePapel } from './itens.ts'
import type { Lugar, Placa } from './itens.ts'
import { Pessoa } from './pessoa.ts'

const PI = Math.PI
/** Lado da sala de quem é gente; o resto está em ITENS. */
const GENTE: Record<string, -1 | 0 | 1> = { cida: 1, concursado: 1, mutirao: 1, caiogerente: 1, caiochefe: 1, cidadiretora: 1, cidaministra: 1, estagiario: 0, estagiario2: 0, conhecido: -1 }
const v = (id: string, name: string, skin: string, shirt: string, hair: string, prop?: Visitor['prop']): Visitor => ({ id, name, skin, shirt, hair, lines: [], ...(prop ? { prop } : {}) })
const ELENCO = {
  cida: v('cida-protocolo', 'Dona Cida', '#a8694a', '#8e4a9e', '#d9d4cc', 'oculos'),
  concursado: v('concursado', 'Seu Nivaldo', '#d9a47c', '#5b7fae', '#6b5a4a'),
  mutirao: v('mutirao', 'Jô', '#7d4a30', '#ffc93c', '#2b1a12', 'bone'),
  estagiario: v('estagiario', 'Caio', '#c98d5c', '#3aa17e', '#4a2c18', 'xerox'),
  estagiario2: v('estagiario2', 'Bia', '#8a5636', '#e0672f', '#2b1a12', 'pasta'),
  conhecido: v('conhecido', 'Tonho', '#b9794f', '#d8322a', '#3a2418'),
}
type Nome = keyof typeof ELENCO

/** Vai e volta do estagiário: mesa da equipe, corredor na frente da fila, copa. */
const ROTA: [number, number][] = [[2.75, -1.75], [2.2, -1.25], [1.75, -1.13], [-1.75, -1.13], [-2.2, -0.95], [-2.25, -0.3]]
const TRECHOS = ROTA.slice(1).map(([x, z], i) => Math.hypot(x - ROTA[i]![0], z - ROTA[i]![1])), TOTAL = TRECHOS.reduce((a, b) => a + b, 0)
function naRota(s: number, out: { x: number; z: number; rumo: number }, volta: boolean) {
  let i = 0; while (i < TRECHOS.length - 1 && s > TRECHOS[i]!) s -= TRECHOS[i++]!
  const a = ROTA[i]!, b = ROTA[i + 1]!, k = clamp(s / TRECHOS[i]!), d = volta ? -1 : 1
  out.x = lerp(a[0], b[0], k); out.z = lerp(a[1], b[1], k); out.rumo = Math.atan2((b[0] - a[0]) * d, (b[1] - a[1]) * d)
}

/** A placa de cada um acompanha a carreira: vale a última promoção comprada. */
const CARREIRA: Partial<Record<Nome, [id: string, placa: string][]>> = {
  estagiario: [['estagiario', 'CAIO, ESTAGIÁRIO'], ['valecoxinha', 'CAIO|ESTAGIÁRIO SÊNIOR'], ['caiogerente', 'CAIO: GERENTE|DE SI MESMO'], ['caiochefe', 'CAIO: CHEFE DA|DONA CIDA']],
  cida: [['cida', 'DONA CIDA|PROTOCOLO'], ['cidadiretora', 'DONA CIDA|DIRETORA-GERAL'], ['cidaministra', 'DONA CIDA|MINISTRA']],
}
function placaDe(nome: Nome): Mesh | null {
  const l = useGame.getState().levels, t = CARREIRA[nome]?.findLast(([id]) => l[id])?.[1] ?? CARREIRA[nome]?.[0]?.[1]; if (!t) return null
  const alto = !l.valecoxinha
  return nome === 'cida' ? placaMesh({ t, w: 0.6, h: 0.22, p: [0, 0.4, 0.775], ...(l.cidaministra ? { fundo: '#ffc93c' } : {}) })
    : placaMesh({ t, w: 0.62, h: alto ? 0.15 : 0.24, p: [0, alto ? 1.74 : 1.79, 0], fundo: l.caiochefe ? '#d8322a' : '#ffc93c', ...(l.caiochefe ? { cor: '#fffaf0' } : {}) })
}

const soma = (l: Record<string, number>) => Object.values(l).reduce((a, b) => a + b, 0)

export function placaMesh(p: Placa) {
  const px = 512, py = Math.round(512 * p.h / p.w)
  const tex = tela(px, py, c => {
    c.fillStyle = p.fundo ?? '#fffaf0'; c.fillRect(0, 0, px, py)
    c.strokeStyle = c.fillStyle = p.cor ?? '#2b2118'; c.lineWidth = 8; c.strokeRect(12, 12, px - 24, py - 24)
    const ls = p.t.split('|'); c.textAlign = 'center'; c.textBaseline = 'middle'
    let f = py / ls.length * 0.72; c.font = `900 ${f}px Impact, "Arial Black", sans-serif`
    f *= Math.min(1, (px - 60) / Math.max(...ls.map(l => c.measureText(l).width))); c.font = `900 ${f}px Impact, "Arial Black", sans-serif`
    ls.forEach((l, i) => c.fillText(l, px / 2, py / 2 + (i - (ls.length - 1) / 2) * Math.min(f * 1.15, py / ls.length)))
  })
  const m = new Mesh(new PlaneGeometry(p.w, p.h), new MeshStandardMaterial({ map: tex, roughness: 0.8 }))
  m.position.set(...p.p); m.rotation.y = p.ry ?? 0
  return m
}

interface Vivo { g: Group; nivel: number; idade: number }
function criar() {
  const raiz = new Group(), mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })
  const base = (p: V3, ry: number) => { const g = new Group(); g.position.set(...p); g.rotation.y = ry; raiz.add(g); return g }
  const copa = base([-3.05, CHAO, -0.55], 0.914), estante = base([-3.62, CHAO, 1.0], 1.5), chao = base([0, CHAO, 0], 0), mesa = base([0, 0, 0], 0)
  const postoCida = base([3.2, CHAO, -0.75], -0.93), postoConc = base([3.35, CHAO, 0.85], -1.35)
  const mc = new Montador(), me = new Montador(), m1 = new Montador(), m2 = new Montador()
  moveis(mc, me, m1, m2)
  const fixo = (m: Montador, pai: Group, z = 0) => { const o = new Mesh(m.fim(), mat); o.position.z = z; o.receiveShadow = true; pai.add(o) }
  fixo(mc, copa); fixo(me, estante); fixo(m1, postoCida, 0.55); fixo(m2, postoConc, 0.55)
  const topo = new Group(); topo.position.y = 0.85; copa.add(topo)
  const pais: Record<Lugar, Group> = { mesa, copa: topo, estante, chao }
  return { raiz, mat, pais, postoCida, postoConc, itens: new Map<string, Vivo>(), gente: new Map<Nome, { p: Pessoa; g: Group; extra: Group; coxinha: Mesh; idade: number; t: number; s: number; volta: boolean; pausa: number; ganho: number; golpe: number; n: number }>() }
}
type Cena = ReturnType<typeof criar>

function carimbinho(mat: MeshStandardMaterial) {
  return new Mesh(new Montador().add(caixa(0.13, 0.05, 0.08, 0.015), '#d9954f', [0, -0.05, 0]).add(cilindro(0.022, 0.03, 0.1), '#8d4a22', [0, 0.02, 0]).fim(), mat)
}
function contratar(c: Cena, nome: Nome, idade: number) {
  const sentada = nome === 'cida' || nome === 'concursado', p = new Pessoa(ELENCO[nome], c.mat, sentada), g = new Group(), extra = new Group()
  g.add(p.raiz, extra)
  const coxinha = new Mesh(G.coxinha, cor('#d98a2b', 0.5)); coxinha.visible = false; g.add(coxinha)
  if (nome === 'cida' || nome === 'concursado') {
    (nome === 'cida' ? c.postoCida : c.postoConc).add(g)
    const m = new Montador(); pilhaDePapel(m, -0.34, 0.58, nome === 'cida' ? 16 : 26, 0.63); pilhaDePapel(m, 0.2, 0.6, 2, 0.63)
    m.add(caixa(0.5, 0.5, 0.06, 0.03), '#5a4636', [0, 0.72, -0.3])
    extra.add(new Mesh(m.fim(), c.mat))
    const minha = placaDe(nome); if (minha) { minha.name = 'placa'; extra.add(minha) } else extra.add(placaMesh({ t: 'VOLTO JÁ', w: 0.6, h: 0.2, p: [0, 0.4, 0.775], fundo: '#ffc93c' }))
    const k = carimbinho(c.mat); k.position.set(0, -0.53, 0.02); p.bracoD.add(k)
  } else {
    c.raiz.add(g); g.position.y = CHAO
    if (nome === 'conhecido') { g.position.set(-3.45, CHAO, 0.18); g.rotation.y = 1.15; extra.add(placaMesh({ t: 'BALCÃO 5', w: 0.6, h: 0.2, p: [0, 1.95, -0.1], fundo: '#24469c', cor: '#fffaf0' })) }
    if (nome === 'mutirao') { g.position.set(3.62, CHAO, 0.05); g.rotation.y = -1.15; const k = carimbinho(c.mat); k.position.set(0, -0.53, 0.02); p.bracoD.add(k) }
    if (nome.startsWith('estagiario')) p.raiz.scale.setScalar(nome === 'estagiario' ? 0.88 : 0.8)
    if (nome.startsWith('estagiario')) { const minha = placaDe(nome); if (minha) { minha.name = 'placa'; extra.add(minha) } else extra.add(placaMesh({ t: 'BIA, ESTAGIÁRIA|DO CAIO', w: 0.62, h: 0.22, p: [0, 1.64, 0], fundo: '#ffc93c' })) }
  }
  c.gente.set(nome, { p, g, extra, coxinha, idade, t: nome === 'estagiario2' ? 1.3 : 0, s: nome === 'estagiario2' ? TOTAL * 0.55 : 0.6, volta: false, pausa: 0, ganho: 9, golpe: 9, n: 0 })
}
/** Coloca (ou refaz, se subiu de nível) o que a melhoria mostra na sala. */
function instalar(c: Cena, id: string, nivel: number, idade: number) {
  if (id in ELENCO) { const n = id as Nome, a = c.gente.get(n); if (a) a.idade = idade; else contratar(c, n, idade) }
  for (const [nome, passos] of Object.entries(CARREIRA) as [Nome, [string, string][]][]) if (passos.some(p => p[0] === id)) { // promoção: troca a placa e comemora
    const a = c.gente.get(nome), velha = a?.extra.getObjectByName('placa'), nova = placaDe(nome); if (!a || !nova) continue
    if (velha) { velha.removeFromParent(); descartar(velha, c.mat) }
    nova.name = 'placa'; a.extra.add(nova); if (idade < 1) a.idade = 0.5
  }
  const it = ITENS[id]; if (!it || (!it.f && !it.placa)) return
  const velho = c.itens.get(id); if (velho) { velho.g.removeFromParent(); descartar(velho.g, c.mat) }
  const g = new Group(); g.position.set(...it.p); g.rotation.y = it.ry ?? 0
  if (it.f) { const m = new Montador(); it.f(m, nivel); const o = new Mesh(m.fim(), c.mat); o.receiveShadow = true; o.castShadow = it.em === 'mesa'; g.add(o) }
  if (it.placa) g.add(placaMesh(it.placa))
  g.userData.x = it.p[0]; g.userData.y = it.p[1]; c.pais[it.em].add(g); c.itens.set(id, { g, nivel, idade })
}
/** Descarta geometrias e texturas próprias, mas não o material compartilhado. */
function descartar(o: Object3D, comum: MeshStandardMaterial) {
  o.traverse(x => { if (!(x instanceof Mesh)) return; x.geometry.dispose(); const m = x.material as MeshStandardMaterial; if (m !== comum) { m.map?.dispose(); m.dispose() } })
}

const rota = { x: 0, z: 0, rumo: 0 }
export default function Setor() {
  const raiz = useRef<Group>(null), cena = useRef<Cena | null>(null), k = useWide()
  const ativo = useRef(0)
  const novos = useRef<Upgrade[]>([])

  useEffect(() => {
    let c: Cena
    const montarTudo = () => { c = cena.current = criar(); raiz.current!.add(c.raiz); for (const [id, n] of Object.entries(useGame.getState().levels)) if (n > 0) instalar(c, id, n, 9) }
    const desmontar = () => { c.raiz.removeFromParent(); for (const a of c.gente.values()) a.coxinha.removeFromParent(); liberarTudo(c.raiz); cena.current = null; novos.current = []; espiada.falta = 0 }
    montarTudo()
    const revelar = () => {
      const lista = [...new Map(novos.current.map(u => [u.id, u])).values()]; novos.current = []
      if (!lista.length) return
      const niveis = useGame.getState().levels
      lista.forEach((u, i) => instalar(c, u.id, niveis[u.id] ?? 1, -0.45 - i * 0.12)) // espera a câmera virar
      const ultimo = lista.at(-1)!, lado = GENTE[ultimo.id] ?? ITENS[ultimo.id]?.lado ?? 0
      emit('chegou', { upgrade: ultimo, mais: lista.length - 1 })
      if (lado !== useGame.getState().olhar && !fx.reduced) { espiada.lado = lado; espiada.falta = 2.3; espiada.idade = 0 }
    }
    const fora = [
      on('buy', e => { novos.current.push(e.upgrade); if (!useGame.getState().treeOpen) revelar() }),
      on('impact', () => { // a equipe trabalha junto com o jogador
        ativo.current = 1.8; let i = 0
        for (const [nome, a] of c.gente) { a.n++; if (nome !== 'concursado' || a.n % 3 === 0) a.golpe = -0.05 * ++i }
      }),
      on('impact', () => { if (espiada.falta > 0 && espiada.idade > 1) espiada.falta = 0 }), // quem quer carimbar não espera
      useGame.subscribe((s, a) => {
        if (a.treeOpen && !s.treeOpen) revelar()
        if (s.olhar !== a.olhar) espiada.falta = 0
        if (s.levels !== a.levels && soma(s.levels) !== soma(a.levels) + 1) { desmontar(); montarTudo() } // recomeçou ou carregou outra partida
      }),
    ]
    return () => { fora.forEach(f => f()); desmontar() }
  }, [])

  useFrame((_, delta) => {
    const c = cena.current; if (!c) return
    const dt = Math.min(delta, 0.05), s = useGame.getState(), calmo = fx.reduced
    if (espiada.falta > 0) { espiada.falta -= dt; espiada.idade += dt }
    ativo.current = Math.max(0, ativo.current - dt); const trabalhando = ativo.current > 0
    for (const [id, a] of c.itens) {
      a.idade += dt
      const e = a.idade >= 0.5 ? 1 : a.idade <= 0 ? 0.0001 : Math.max(0.0001, calmo ? 1 : backOut(a.idade / 0.5))
      a.g.scale.setScalar(e); a.g.position.y = a.g.userData.y + (1 - clamp(a.idade / 0.35)) * (calmo ? 0 : 0.35)
      if (ITENS[id]!.em === 'mesa') { const x = a.g.userData.x as number; a.g.position.x = Math.sign(x) * (1.6 + (Math.abs(x) * 3 - 1.6) * lerp(0.3, 1, k)) / 3 } // mesma regra dos objetos da mesa
    }
    for (const [nome, a] of c.gente) {
      const n = s.levels[nome] ?? 1, p = a.p, ritmo = 0.8 + n * 0.4
      a.idade += dt; a.t += dt * ritmo; a.ganho += dt
      a.g.scale.setScalar(a.idade >= 0.5 ? 1 : a.idade <= 0 ? 0.0001 : Math.max(0.0001, backOut(a.idade / 0.5)))
      a.g.visible = !s.ended // o elenco do final é outro
      const t = a.t, festa = a.idade > 0 && a.idade < 1.6 // acena ao chegar
      let bD = -0.1, bE = -0.1, cx = 0, cy = Math.sin(t * 0.7) * 0.2, bate = false
      const g0 = a.golpe; a.golpe += dt
      // ergue rápido, bate, descansa; uma vez por carimbada do jogador
      const carimba = () => { bate = g0 < 0.13 && a.golpe >= 0.13; return a.golpe > 0 && a.golpe < 0.11 ? -2.15 : -1.3 }
      if (nome === 'cida') { bD = carimba(); bE = -1.25; cx = 0.18; cy = Math.sin(t * 0.5) * 0.3 }
      else if (nome === 'mutirao') { bD = carimba(); bE = -0.6; p.corpo.position.y = calmo || a.golpe > 0.3 ? 0 : Math.max(0, Math.sin(a.golpe / 0.3 * PI)) * 0.05 }
      else if (nome === 'concursado') { // cochila, acorda, carimba um pouco e volta a cochilar
        const dorme = a.golpe > 0.6
        if (dorme) { bD = bE = -1.2; cx = 0.42 + Math.sin(t * 1.6) * 0.05; cy = 0.1 } else { bD = carimba(); bE = -1.2; cx = 0.1 }
        p.olhos.scale.y = dorme ? 0.08 : 1
      } else if (nome === 'conhecido') { const ac = t % 5 < 2.4; bD = ac ? -2.7 : -0.1; p.bracoD.rotation.z = ac ? 0.25 + Math.sin(t * 11) * 0.3 : 0.12; cy = 0.1 }
      else { // estagiários
        bD = bE = nome === 'estagiario' ? -1.12 : -1.02
        const espera = nome === 'estagiario' ? 0 : TOTAL, chegou = Math.abs(a.s - espera) < 0.02
        if (!trabalhando) { // você parou: ele volta para o posto dele, à vista, e espera
          if (chegou) { a.s = espera; a.volta = espera > 0; cx = -0.05; cy = Math.sin(t * 0.8) * 0.5 } else { a.volta = a.s > espera; const p1 = dt * 1.1; a.s = Math.abs(a.s - espera) <= p1 ? espera : a.s + (a.volta ? -p1 : p1) }
        }
        else if (a.pausa > 0) { a.pausa -= dt * ritmo; cx = 0.15 }
        else { a.s += dt * (a.volta ? -1 : 1) * (0.8 + n * 0.35); if (a.s <= 0 || a.s >= TOTAL) { a.s = clamp(a.s, 0, TOTAL); a.volta = !a.volta; a.pausa = 1; bate = true } }
        naRota(a.s, rota, a.volta); if (!trabalhando && chegou) rota.rumo = Math.atan2(-rota.x, 1.4 - rota.z) // olha para você
        a.extra.rotation.y = Math.atan2(-rota.x, 1.4 - rota.z) - a.g.rotation.y; a.g.position.x = rota.x; a.g.position.z = rota.z
        const d = Math.atan2(Math.sin(rota.rumo - a.g.rotation.y), Math.cos(rota.rumo - a.g.rotation.y)); a.g.rotation.y += d * (1 - Math.exp(-9 * dt))
        const parado = trabalhando ? a.pausa > 0 : chegou, ps = parado ? 0 : Math.sin(t * 9)
        p.pernaE.rotation.x = ps * 0.65; p.pernaD.rotation.x = -ps * 0.65; p.corpo.position.y = parado || calmo ? 0 : Math.abs(Math.cos(t * 9)) * 0.045; p.corpo.rotation.x = 0.07
      }
      if (festa && nome !== 'estagiario' && nome !== 'estagiario2') { bD = -2.7 + Math.sin(a.idade * 18) * 0.25; cx = -0.1; bate = false; p.olhos.scale.y = 1 }
      p.bracoD.rotation.x = aprox(p.bracoD.rotation.x, bD, 26, dt); p.bracoE.rotation.x = aprox(p.bracoE.rotation.x, bE, 14, dt)
      p.cranio.rotation.x = aprox(p.cranio.rotation.x, cx, 8, dt); p.cranio.rotation.y = aprox(p.cranio.rotation.y, cy, 5, dt)
      const kc = p.bracoD.children[0]; if (kc) kc.rotation.x = -p.bracoD.rotation.x
      // cada carimbada da equipe solta uma coxinha
      if (bate && a.ganho > 0.5) a.ganho = 0
      const g = a.ganho / 0.7; a.coxinha.visible = g < 1
      if (g < 1) { a.coxinha.position.set(0.2, (nome === 'cida' || nome === 'concursado' ? 0.85 : 1.6) + g * 0.55, 0.5); a.coxinha.scale.setScalar(0.13 * Math.sin(Math.min(1, g * 1.4 + 0.15) * PI * 0.75 + 0.3)); a.coxinha.rotation.y = g * 7 }
    }
  })
  return <group ref={raiz} />
}
