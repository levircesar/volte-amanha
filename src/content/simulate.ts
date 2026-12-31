/** Validador + simulação de balanceamento. Rodar: node src/content/simulate.ts (lista cada compra da semente 1 do jogador misto). */
import { melhorCompra } from '../game/dica.ts'
import { spawn } from 'node:child_process'
import { mediaSorte, SORTE_INICIAL, podeTrocarFoco, DIA_SEGUNDOS, PREMIO_DIA, antiguidade, falta, forcaPoder, TOTAL_QUEUE, BOSS_AT, DECRETO, DECRETO_RECARGA, PODERES, bloqueado, ramosCompletos, BASE_STATS, CHARGE_SECONDS, COOLDOWN_SECONDS, RECARGA_SECONDS, SLAM_SECONDS, actions, computeStats, isUnlocked, live, tick, upgradeCost, useGame } from '../game/engine.ts'
import type { Branch, Rarity, Stat, Upgrade } from '../game/types.ts'
import { DOCS } from './docs.ts'
import { BOSS_QUESTIONS, MILESTONES, QUALITY_LINES, TICKER } from './texts.ts'
import { UPGRADES } from './upgrades.ts'
import { VISITORS } from './visitors.ts'

const errors: string[] = []
const check = (ok: boolean, msg: string) => { if (!ok) errors.push(msg) }

// ---------- validador ----------
/** O que cada ramo promete. Um número que decide a escolha só existe no ramo dele. */
const DONO: Partial<Record<Stat, Branch>> = { people: 'fila', ricochet: 'fila', value: 'dinheiro', chargeSpeed: 'braco', cooldownSpeed: 'braco', paperMax: 'papel', paperSpeed: 'papel', packPrize: 'papel', perfectBonus: 'tinta', perfectWindow: 'tinta', inkMax: 'tinta', bossQuestions: 'equipe', bossExit: 'equipe', bossHelp: 'equipe', inkSpeed: 'tinta', freshStamps: 'tinta', autoRate: 'equipe', critMult: 'jeitinho', comboStep: 'cafe', comboCap: 'cafe', frenzyTime: 'cafe', dayPay: 'expediente', morning: 'expediente', lunch: 'expediente', seniority: 'expediente', eventRate: 'sistema', queuePower: 'sistema' }
function validate() {
  const dup = (a: string[], what: string) => check(new Set(a).size === a.length, `${what} repetido: ${a.filter((x, i) => a.indexOf(x) !== i)}`)
  const len = (s: string, n: number, what: string) => check(s.length > 0 && s.length <= n, `${what} com ${s.length}/${n}: ${s}`)
  dup(VISITORS.map(v => v.id), 'visitante'); check(VISITORS.length === 14, `visitantes: ${VISITORS.length}`)
  for (const v of VISITORS) {
    check(v.lines.length >= 5, `${v.id}: poucas falas`); v.lines.forEach(l => len(l, 70, v.id))
    for (const c of [v.skin, v.shirt, v.hair]) check(/^#[0-9a-f]{6}$/i.test(c), `${v.id}: cor ${c}`)
  }
  const min: Record<Rarity, number> = { comum: 28, urgente: 14, raro: 9, dourado: 6, amaldicoado: 5 }
  for (const r of Object.keys(min) as Rarity[]) check(DOCS.filter(d => d.rarity === r).length >= min[r], `docs ${r}: ${DOCS.filter(d => d.rarity === r).length}/${min[r]}`)
  dup(DOCS.map(d => d.title), 'documento'); for (const d of DOCS) { len(d.title, 34, 'título'); len(d.body, 90, 'corpo') }
  check(BOSS_QUESTIONS.length >= 25, 'poucas perguntas'); BOSS_QUESTIONS.forEach(q => len(q, 80, 'pergunta')); dup(BOSS_QUESTIONS, 'pergunta')
  check(TICKER.length >= 25, 'poucas manchetes'); dup(TICKER, 'manchete')
  check(MILESTONES.map(m => m.at).join() === '10,50,100,250,750,1000,2500,5000,10000,25000,50000,100000,200000,350000,500000,700000,850000,950000,1000000', 'marcos errados')
  for (const [q, l] of Object.entries(QUALITY_LINES)) { check(l.length >= 6, `${q}: poucas falas`); l.forEach(x => len(x, 16, q)) }

  const by = new Map(UPGRADES.map(u => [u.id, u]))
  dup(UPGRADES.map(u => u.id), 'id'); dup(UPGRADES.map(u => u.name), 'nome'); dup(UPGRADES.map(u => u.icon), 'ícone'); dup(UPGRADES.map(u => `${u.x},${u.y}`), 'célula')
  check(Math.abs(UPGRADES.length - 111) <= 4, `upgrades: ${UPGRADES.length}`); check(UPGRADES.filter(u => u.big).length >= 8, 'poucos nós grandes')
  const root = by.get('raiz'); check(!!root && root.x === 0 && root.y === 0 && !root.requires.length, 'raiz inválida')
  const edges: [Upgrade, Upgrade][] = []
  for (const u of UPGRADES) {
    check(Number.isFinite(u.x) && Number.isInteger(u.y) && u.max >= 1 && u.cost > 0 && u.growth >= 1, `${u.id}: números`)
    check(u.id === 'raiz' || u.requires.length > 0, `${u.id}: segunda raiz`)
    len(u.name, 30, 'nome'); len(u.joke, 60, 'piada')
    for (const r of u.requires) { const p = by.get(r); if (!p) check(false, `${u.id}: requer ${r}?`); else { edges.push([p, u]); check(r === 'raiz' || Math.hypot(p.x - u.x, p.y - u.y) <= 2.3, `${r}-${u.id}: longe`) } }
  }
  for (const u of UPGRADES) { for (const e of u.effects) check(u.id === 'raiz' || !!u.excl || !DONO[e.stat] || DONO[e.stat] === u.branch, `${u.id}: ${e.stat} é do ramo ${DONO[e.stat]}`); for (const r of u.requires) check((by.get(r)?.y ?? 99) < u.y, `${u.id}: não desce`) }
  for (const [a, b] of edges) for (const n of UPGRADES) {
    if (n === a || n === b || a.id === 'raiz') continue // o fio do Crachá corre reto por cima das colunas
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((n.x - a.x) * dx + (n.y - a.y) * dy) / (dx * dx + dy * dy)))
    check(Math.hypot(a.x + t * dx - n.x, a.y + t * dy - n.y) > 0.4, `linha ${a.id}-${b.id} passa em ${n.id}`)
  }
  const side = (a: Upgrade, b: Upgrade, c: Upgrade) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
  edges.forEach(([a, b], i) => edges.slice(i + 1).forEach(([c, d]) => {
    if (a === c || a === d || b === c || b === d) return
    check(!(side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0), `linhas cruzam: ${a.id}-${b.id} e ${c.id}-${d.id}`)
  }))
  for (const u of UPGRADES) { const ps = u.requires.map(r => by.get(r)!).filter(p => p.id !== 'raiz'); check(!ps.length || ps.some(p => p.cost <= u.cost), `${u.id}: mais barato que todos os pais`) }
  const seen = new Set(['raiz']); for (let i = 0; i < UPGRADES.length; i++) for (const u of UPGRADES) if (u.requires.some(r => seen.has(r))) seen.add(u.id)
  for (const u of UPGRADES) check(seen.has(u.id), `${u.id}: inalcançável`)
  const used = new Set(UPGRADES.flatMap(u => u.effects.map(e => e.stat)))
  for (const s of Object.keys(BASE_STATS) as Stat[]) check(used.has(s), `stat sem upgrade: ${s}`)
  const full = computeStats(Object.fromEntries(UPGRADES.map(u => [u.id, u.max])))
  check(CHARGE_SECONDS / full.chargeSpeed >= 0.05, `erguer rápido demais: ${CHARGE_SECONDS / full.chargeSpeed}`)
  console.log(`Conteúdo: ${VISITORS.length} visitantes, ${DOCS.length} docs, ${UPGRADES.length} upgrades (${TOTAL_LEVELS} níveis, ${UPGRADES.filter(u => u.big).length} grandes)`)
  console.log(`Árvore completa: erguer ${(CHARGE_SECONDS / full.chargeSpeed).toFixed(2)}s, papel ${(COOLDOWN_SECONDS / full.cooldownSpeed).toFixed(2)}s`, JSON.stringify(full))
}
const TOTAL_LEVELS = UPGRADES.reduce((n, u) => n + u.max, 0)

// ---------- robô ----------
// A qualidade é sorteada pela habilidade (premissa do alvo), então perfectWindow não ajuda o robô: resultado conservador.
/** perfeito = fração das carimbadas em que espera o verde; no resto, martela a cps cliques por segundo. */
interface Skill { name: string; perfeito: number; cps: number; event: number; think: number; ativo: number }
const SKILLS: Skill[] = [
  { name: 'martelo', perfeito: 0, cps: 6, event: 0.7, think: 4, ativo: 0.75 },
  // calibrado por uma partida de verdade: 10 mil atendidos aos 17 minutos
  { name: 'pessoa', perfeito: 0.45, cps: 3, event: 0.6, think: 10, ativo: 0.7 },
  // o dono do jogo, pela foto da partida dele: aos 26 minutos, uns 46 níveis e 15 a 30 mil por segundo
  { name: 'lento', perfeito: 0.3, cps: 2, event: 0.4, think: 15, ativo: 0.35 },
  { name: 'misto', perfeito: 0.6, cps: 5, event: 0.8, think: 4, ativo: 0.85 },
  { name: 'paciente', perfeito: 1, cps: 4, event: 1, think: 3, ativo: 0.97 },
  { name: 'segurador', perfeito: 0.6, cps: 5, event: 0.5, think: 3, ativo: 1 }, // não solta o botão nunca
]
/** `dica` joga como o dono, mas leva tudo que o 💡 da árvore aponta. `fiel` segue uma linha só desde o começo; o resto é compra de `valor`. */
type Strategy = 'barato' | 'valor' | 'fiel' | 'dono' | 'dica'
const DT = 1 / 60, LIMIT = 150 * 60

function income(st: Record<Stat, number>, k: Skill, lv = useGame.getState().levels) {
  const run = k.perfeito > 0.9 ? 99 : k.perfeito / (1 - k.perfeito), cm = 1 + Math.min(run, st.comboCap) * st.comboStep
  const rar = (80 + st.luck * (42 + 45 + 48 + 30)) / (80 + st.luck * 20)
  const per = (k.perfeito * st.perfectBonus * cm + 1 - k.perfeito) * st.value * rar * st.people * (1 + Math.floor(st.ricochet) * 0.5) * (1 + st.critChance * (st.critMult - 1))
  const cycle = (k.perfeito * (1 - st.perfectWindow) + (1 - k.perfeito) * 0.35) * CHARGE_SECONDS / st.chargeSpeed + 0.12 + SLAM_SECONDS + COOLDOWN_SECONDS / st.cooldownSpeed
    + (RECARGA_SECONDS / st.inkSpeed * 0.7 + 0.2) / st.inkMax + (RECARGA_SECONDS / st.paperSpeed * 0.7 + 0.2) / st.paperMax // paradas para molhar e pegar papel
  const tipico = st.value * st.perfectBonus * cm * st.people * (1 + Math.floor(st.ricochet) * 0.5) * mediaSorte(st) / SORTE_INICIAL // o `typicalGain` do motor: maço e dia pagam nele
  return (per + (lv.maco ? tipico * st.packPrize / 8 : 0)) / cycle * (1 + st.frenzyTime * 5 / DIA_SEGUNDOS) * (1 + st.morning * 0.44 + st.lunch * 0.11) * antiguidade({ ...useGame.getState(), stats: st }) + tipico * st.dayPay * PREMIO_DIA / DIA_SEGUNDOS + st.autoRate * st.value * 0.6
}
/** Pessoas por segundo, contando equipe e poderes. */
function vazao(st: Record<Stat, number>, lv: Record<string, number>, k: Skill) {
  const cycle = (1 - st.perfectWindow) * CHARGE_SECONDS / st.chargeSpeed + (lv.dedo ? 0 : 0.15) + SLAM_SECONDS + COOLDOWN_SECONDS / st.cooldownSpeed
  let porCarimbada = st.people * (1 + Math.floor(st.ricochet) * 0.5)
  for (const [id, p] of Object.entries(PODERES)) if (lv[id]) porCarimbada += (p.gente * forcaPoder(st) + (p.parte ?? 0) * lv[id]! * TOTAL_QUEUE) * st.queuePower / p.cada
  return (porCarimbada / cycle + st.autoRate) * k.ativo + (lv.decreto ? DECRETO / DECRETO_RECARGA : 0)
}
let carreira = '', foco = '', minuto = 0
/** Quem persegue um final joga normal até aqui (minutos); depois o ramo dele passa na frente. */
const MEIO = 24
/** Todo mundo junta dinheiro para o Decreto quando ele fica a esta distância (segundos de ganho). */
const JUNTA = 180
/** Depois de tanto tempo juntando (segundos), o jogador desiste do botão caro e leva o melhor que já dá para pagar. Para o Decreto e para o ramo que ele persegue, espera. */
const PACIENCIA = 130
/** Joga como o dono: o mais barato de qualquer ramo até VIRA; depois escolhe a linha `foco` e só leva o resto quando é troco. */
const VIRA = 12
function escolheDono(open: Upgrade[], k: Skill): Upgrade | undefined {
  const s = useGame.getState(), now = income(s.stats, k) * k.ativo, feito = ramosCompletos(s.levels).includes(foco as Branch)
  const dec = open.find(u => u.id === 'decreto'); if (feito) { if (s.levels.decreto) return; if (dec) return dec }
  const outras = open.filter(u => u.id !== 'decreto').sort((a, b) => upgradeCost(a) - upgradeCost(b)); if (minuto < VIRA || feito) return outras[0]
  const dele = outras.find(u => u.branch === foco), resto = outras.find(u => u.branch !== foco)
  return !dele || (resto && upgradeCost(resto) <= now * (upgradeCost(dele) - s.coins <= now * 240 ? 9 : 60)) ? resto : dele
}
function choose(strategy: Strategy, k: Skill, jaPaga = false): Upgrade | undefined {
  const s = useGame.getState(), open = UPGRADES.filter(u => (s.levels[u.id] ?? 0) < u.max && isUnlocked(u, s.levels) && !bloqueado(u, s.levels) && (!u.excl || u.id === carreira) && (!jaPaga || upgradeCost(u) <= s.coins))
  if (strategy === 'dica') { const cargo = open.find(u => u.excl); return cargo && upgradeCost(cargo) <= s.coins ? cargo : melhorCompra(s) ?? escolheDono(open, k) } // o cargo é escolha da pessoa: leva quando pode
  if (strategy === 'dono') return escolheDono(open, k)
  const now = income(s.stats, k), v0 = vazao(s.stats, s.levels, k)
  const perseguindo = !!foco && !ramosCompletos(s.levels).includes(foco as Branch)
  if (foco && !perseguindo && s.levels.decreto) return // conseguiu o ramo e o Decreto: agora é só carimbar até o fim
  const decreto = open.find(u => u.id === 'decreto')
  if (decreto && !perseguindo && upgradeCost(decreto) <= now * k.ativo * JUNTA + s.coins) return decreto // −10 mil por clique: ninguém deixa passar
  const fiel = strategy === 'fiel'
  if (fiel && perseguindo) { // junta para a próxima da linha dele; só olha as outras quando ela ainda está longe
    const dele = open.filter(u => u.branch === foco && u.id !== 'decreto').sort((a, b) => upgradeCost(a) - upgradeCost(b))[0]
    if (dele && upgradeCost(dele) - s.coins <= now * k.ativo * 120) return dele
  }
  /** Se há outra coisa para comprar logo, ninguém espera mais de dois minutos por um botão só. */
  const espera = (c: number) => (c - s.coins) / (now * k.ativo) > 120 ? 6 : 1
  const score = (u: Upgrade) => {
    const c = upgradeCost(u) * espera(upgradeCost(u)); if (u.id === 'decreto') return Infinity
    if (perseguindo && (fiel || minuto >= MEIO) && u.branch === foco) return c
    if (strategy === 'barato') return c * (perseguindo ? 4 : 1)
    const lv = { ...s.levels, [u.id]: (s.levels[u.id] ?? 0) + 1 }, st = computeStats(lv)
    const melhora = Math.max(income(st, k, lv) / now, 1 + (vazao(st, lv, k) / v0 - 1) * 0.7) - 1 // coxinha ou fila andando: o jogador gosta dos dois
    return c * (1 + 1 / Math.max(melhora, 0.01) * 0.3)
  }
  let best: Upgrade | undefined, b = Infinity
  for (const u of open) { const v = score(u); if (v < b) { b = v; best = u } }
  return best
}
function rng(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

interface Run { dias: number; first: number; early: number; earlyGap: number; gap: number; gapAt: number; t400: number; tGoal: number; levels: number; nodes: number; buys: [number, string][]; final: string; ramos: number; ramoCompleto: boolean; carreira: string; clique: number[]; avalanche: number; fim300: number; pico: number; filaDecreto: number; n30: number; n45: number; cheia: number; marcos: Record<number, number>; charge: number; cycle: number; trips: number }
function play(k: Skill, strategy: Strategy, seed: number): Run {
  Math.random = rng(seed); useGame.setState({ finais: [] }); actions.reset(); minuto = 0; carreira = ['carimbador', 'chefe', 'rei'][seed % 3]!
  const marcos: Record<number, number> = {}; let n30 = NaN, n45 = NaN, cheia = NaN
  const clique: number[] = [], porClique = () => { const { stats: x } = useGame.getState(); return x.people * (1 + Math.floor(x.ricochet) * 0.5) }; let avalanche = 0, parado = 0, filaDecreto = 0, t700 = NaN, pico = 0, minutoFila = [0]
  const bot = rng(seed * 7919 + 13), buys: [number, string][] = [], visits: number[] = []
  let ultima = 0, desistiu = 0, olhou = 0, impaciente = false
  let treeLeft = 0, notice = -1, evKey: unknown = null, evWait = 0, evTry = false, t400 = NaN
  let stamp = -1, waits = true, click = 0 // decisão por carimbada: esperar o verde (com reação) ou martelar
  let want = choose(strategy, k), t = 0
  for (; t < LIMIT; t += DT) {
    const s = useGame.getState(); if (s.ended) break
    minuto = t / 60; if (Number.isNaN(n30) && t >= 1800) n30 = buys.length / TOTAL_LEVELS; if (Number.isNaN(n45) && t >= 2700) n45 = buys.length / TOTAL_LEVELS; if (Number.isNaN(cheia) && buys.length >= TOTAL_LEVELS * 0.9) cheia = t
    if (Number.isNaN(t700) && s.served >= TOTAL_QUEUE - 300_000) t700 = t
    if (t >= minutoFila.length * 5) { minutoFila.push(s.served); if (!s.levels.decreto) pico = Math.max(pico, s.served - (minutoFila.at(-13) ?? 0)) } // gente que saiu no último minuto
    if (t >= clique.length * 600) clique.push(porClique()); if (s.levels.decreto && !s.treeOpen) avalanche += DT; if (s.levels.decreto && !filaDecreto) filaDecreto = s.served
    for (const m of [10_000, 100_000, 300_000, 600_000]) if (!marcos[m] && s.served >= m) marcos[m] = t
    if (Number.isNaN(t400) && s.served >= BOSS_AT) t400 = t
    if (foco && s.levels.raiz && s.foco !== foco && (strategy === 'fiel' || minuto >= (strategy === 'dono' || strategy === 'dica' ? VIRA : MEIO)) && podeTrocarFoco()) actions.especializar(foco as Branch)
    if (s.treeOpen) {
      if ((treeLeft -= DT) <= 0) {
        if (want && s.coins >= upgradeCost(want) && actions.buy(want.id)) { buys.push([t, want.id]); ultima = t; want = choose(strategy, k); treeLeft = 0.8 }
        else { actions.setTree(false); notice = -1 }
      }
    } else {
      if (!want) want = choose(strategy, k)
      if (strategy === 'dica' && want && s.coins < upgradeCost(want) && t - olhou > 20) { olhou = t; want = choose(strategy, k) ?? want } // o 💡 também aparece no botão Melhorias
      if (want && want.id !== 'decreto' && (want.branch !== foco || strategy === 'dono' || strategy === 'dica') && t - Math.max(ultima, desistiu) > PACIENCIA && s.coins < upgradeCost(want)) { desistiu = t; want = choose(strategy, k, true) ?? want; impaciente = true }
      const kind = s.event?.kind
      if (kind !== evKey) { evKey = kind; evWait = 1.5; evTry = bot() < k.event }
      if (kind && kind !== 'sexta' && evTry) { if ((evWait -= DT) <= 0) { actions.hitEvent(); evWait = 0.25 } }
      else {
        if (want && s.coins >= upgradeCost(want) && !s.boss && !s.event && live.phase !== 'slamming') { if (notice < 0) notice = t + bot() * 2; if (t >= notice) { if (!impaciente) want = choose(strategy, k); impaciente = false; actions.setTree(true); visits.push(t); treeLeft = k.think } }
        if (s.stamps !== stamp) { stamp = s.stamps; waits = bot() < k.perfeito; click = waits ? 0.12 + bot() * 0.2 : 1 / k.cps }
        if (live.phase === 'esperando') { if ((parado += DT) >= 0.7) { parado = 0; actions.recarregar(falta() ?? 'tinta') } } // percebe e vai na tecla ou no medidor
        else if (live.phase === 'molhando' || live.phase === 'pegando') { if ((click -= DT) <= 0) { actions.recarregar(live.phase === 'molhando' ? 'tinta' : 'papel'); click = 1 / k.cps } } // repetir apressa
        else if (s.levels.dedo) { if (t % 20 < 20 * k.ativo) { if (!live.held) actions.press() } else actions.release() } // depois do Dedo de Concursado, segura e descansa de vez em quando
        else if (!waits || (live.phase === 'charging' && live.charge >= 1 - s.stats.perfectWindow)) { if ((click -= DT) <= 0) { actions.press(); actions.release(); click = 1 / k.cps } }
      }
    }
    tick(DT)
  }
  const s = useGame.getState(); let gap = 0, gapAt = 0, earlyGap = 0
  const times = [0, ...buys.map(b => b[0]), t]
  for (let i = 1; i < times.length; i++) { const g = times[i]! - times[i - 1]!; if (g > gap) { gap = g; gapAt = times[i - 1]! } if (times[i - 1]! < 300) earlyGap = Math.max(earlyGap, g) }
  const levels = Object.values(s.levels).reduce((a, b) => a + b, 0)
  return { dias: s.dia, first: buys[0]?.[0] ?? NaN, early: buys.filter(b => b[0] < 300).length, trips: visits.filter(v => v < 300).length, earlyGap, gap, gapAt, t400, tGoal: s.ended ? t : NaN, levels: levels / TOTAL_LEVELS, nodes: Object.keys(s.levels).length / UPGRADES.length, buys, final: s.final ?? '', ramos: ramosCompletos(s.levels).length, ramoCompleto: !!foco && ramosCompletos(s.levels).includes(foco as Branch), carreira, clique, avalanche, filaDecreto, n30, n45, cheia: Number.isNaN(cheia) ? 1 : cheia / t, fim300: t - t700, pico, marcos,
    charge: CHARGE_SECONDS / s.stats.chargeSpeed, cycle: CHARGE_SECONDS / s.stats.chargeSpeed + SLAM_SECONDS + COOLDOWN_SECONDS / s.stats.cooldownSpeed }
}

// ---------- relatório ----------
const mmss = (t: number) => Number.isNaN(t) ? '--:--' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
const sorted = (a: number[]) => [...a].sort((x, y) => x - y), med = (a: number[]) => sorted(a)[Math.floor(a.length / 2)]!
const CARREIRAS = ['carimbador', 'chefe', 'rei'], fimDe = (runs: Run[], n: string) => med(runs.filter(r => r.carreira === n).map(r => r.tGoal)) ?? NaN
const realRandom = Math.random
const sementes = Number(process.argv[3] ?? 9)
/** Um tipo de jogador: joga todas as sementes e confere os alvos. */
function relatar(nome: string, strategy: Strategy, ramo: string) {
  const k = SKILLS.find(x => x.name === nome)!; foco = ramo
  const runs = Array.from({ length: sementes }, (_, i) => play(k, strategy, i + 1)), c = (f: (r: Run) => number) => { const v = sorted(runs.map(f)); return [med(v), v[0]!, v.at(-1)!] as const }
  const T = (f: (r: Run) => number) => { const [m, a, b] = c(f); return `${mmss(m)} (${mmss(a)}-${mmss(b)})` }, N = (f: (r: Run) => number, u = 's') => { const [m, a, b] = c(f); return `${m.toFixed(0)}${u} (${a.toFixed(0)}-${b.toFixed(0)})` }
  const tag = `${nome}/${strategy}${ramo ? '/' + ramo : ''}`, inside = (v: number, a: number, b: number, what: string) => check(v >= a && v <= b, `${tag}: ${what} = ${v.toFixed(2)}, alvo ${a}-${b}`)
  const comDecreto = runs.filter(r => r.filaDecreto)
  const passou = runs.filter(r => !Number.isNaN(r.tGoal))
  const porCarreira = CARREIRAS.map(n => `${n} ${mmss(fimDe(runs, n))}`).join(', ')
  console.log(`\n${tag}: 1ª compra ${N(r => r.first)} | até 5min ${N(r => r.early, '')} compras | intervalo máx. até 5min ${N(r => r.earlyGap)}, total ${N(r => r.gap)} | chefão ${T(r => r.t400)} | 10 mil ${T(r => r.marcos[10_000] ?? NaN)} | 100 mil ${T(r => r.marcos[100_000] ?? NaN)} | 300 mil ${T(r => r.marcos[300_000] ?? NaN)} | 600 mil ${T(r => r.marcos[600_000] ?? NaN)} | FIM ${T(r => r.tGoal)} em ${passou.length}/${runs.length} | dias ${N(r => r.dias, '')} | níveis ${N(r => r.levels * 100, '%')} | compras ${N(r => r.buys.length, '')} | árvore aos 30 min ${N(r => r.n30 * 100, '%')}, aos 45 ${N(r => r.n45 * 100, '%')}, 90% pronta em ${N(r => r.cheia * 100, '%')} da partida`)
  console.log(`  por carreira : ${porCarreira} | decreto em ${comDecreto.length}/${runs.length}${comDecreto.length ? ` com ${Math.round(med(comDecreto.map(r => r.filaDecreto)) / 1e4)}% da fila, dura ${med(comDecreto.map(r => r.avalanche)).toFixed(0)}s` : ''} | finais ${[...new Set(runs.map(r => r.final || '?'))].map(f => `${f} ${runs.filter(r => (r.final || '?') === f).length}`).join(', ')} | ramos completos ${N(r => r.ramos, '')} | gente/clique a cada 10 min ${Array.from({ length: 6 }, (_, i) => med(runs.map(r => r.clique[i + 1] ?? NaN))).map(n => n.toFixed(0)).join(' ')} | maior espera em ${mmss(med(runs.map(r => r.gapAt)))} | últimos 300 mil em ${N(r => r.fim300)} | minuto mais cheio antes do decreto ${N(r => r.pico / 1000, ' mil')}`)
  if (ramo) console.log(`  linha ${ramo} pronta em ${T(r => { const n = UPGRADES.filter(u => u.branch === ramo && !u.excl && u.id !== 'decreto' && u.id !== 'raiz').reduce((a, u) => a + u.max, 0), b = r.buys.filter(b => { const u = UPGRADES.find(x => x.id === b[1])!; return u.branch === ramo && !u.excl && u.id !== 'decreto' && u.id !== 'raiz' }); return b.length >= n ? b[n - 1]![0] : NaN })}`)
  if (process.argv[4]) for (const r of runs) console.log(`  ${r.carreira}: fim ${mmss(r.tGoal)}, 10 mil ${mmss(r.marcos[10_000] ?? NaN)}, 100 mil ${mmss(r.marcos[100_000] ?? NaN)}, decreto ${mmss(r.buys.find(b => b[1] === 'decreto')?.[0] ?? NaN)} em ${Math.round(r.filaDecreto / 1e4)}%, dura ${r.avalanche.toFixed(0)}s, final ${r.final}, espera ${r.gap.toFixed(0)}s em ${mmss(r.gapAt)} por ${r.buys.find(b => b[0] > r.gapAt)?.[1] ?? 'fim'}, esperas ${r.buys.filter((b, i) => i && b[0] - r.buys[i - 1]![0] > 100).map(b => `${mmss(b[0])} ${b[1]}`).join(' ')}, falta ${UPGRADES.filter(u => (!ramo || u.branch === ramo) && !u.excl && r.buys.filter(b => b[1] === u.id).length < u.max).map(u => `${u.id} ${r.buys.filter(b => b[1] === u.id).length}/${u.max}`).join(' ')}`)
  if (process.argv[4] === 'c') console.log('  semente 1: ' + runs[0]!.buys.map(([t, id]) => `${mmss(t)} ${id}`).join(', '))
  check(passou.length === runs.length, `${tag}: só ${passou.length}/${runs.length} terminaram em ${LIMIT / 60} min`)
  runs.forEach((r, i) => check(r.earlyGap <= (strategy === 'fiel' ? 130 : nome === 'martelo' ? 90 : 75), `${tag} semente ${i + 1}: ${r.earlyGap.toFixed(0)}s sem comprar nos primeiros 5min`))
  // o Decreto é o auge, não um atalho: vale para todo mundo, inclusive quem segura o botão sem parar
  inside(c(r => r.fim300)[0], 215, Infinity, 'últimos 300 mil (s, mediana)'); inside(c(r => r.fim300)[1], nome === 'pessoa' ? 215 : 185, Infinity, 'últimos 300 mil, partida mais rápida (s)') // quem joga perfeito ou nunca solta o botão pode ser um pouco mais rápido
  inside(c(r => r.pico)[2], 0, 110_000, 'gente em um minuto antes do Decreto, pior partida')
  const comTempo = comDecreto.filter(r => r.filaDecreto < TOTAL_QUEUE * 0.85) // comprado logo depois da última visita
  if (comTempo.length) { inside(med(comTempo.map(r => r.avalanche)), 55, 150, 'segundos do Decreto ao fim (mediana)'); inside(Math.min(...comTempo.map(r => r.avalanche)), 40, 150, 'segundos do Decreto ao fim (mínimo)') }
  if (comDecreto.length) inside(DECRETO / med(comDecreto.map(r => r.clique.at(-1)!)), 16, Infinity, 'Decreto em cliques normais')
  if (ramo) { check(runs.filter(r => r.final === ramo || r.ramoCompleto).length >= runs.length * 0.6, `${tag}: ramo completo só em ${runs.filter(r => r.ramoCompleto).length}/${runs.length}`); check(runs.filter(r => r.final === ramo).length >= runs.length * 0.6, `${tag}: final do ramo só em ${runs.filter(r => r.final === ramo).length}/${runs.length}`); inside(c(r => r.tGoal)[0] / 60, 40, 95, 'minutos até o fim') }
  else {
    check(comDecreto.length > runs.length / 2, `${tag}: decreto só em ${comDecreto.length}/${runs.length}`)
    if (nome === 'pessoa') { // o ritmo de uma pessoa de verdade é a referência; os outros robôs são mais rápidos
      inside(c(r => r.first)[0], 0, 20, '1ª compra (mediana)'); inside(c(r => r.t400)[0] / 60, 3, 5.5, 'minutos até o chefão'); inside(c(r => r.tGoal)[0] / 60, 50, 70, 'minutos até o fim')
      inside(c(r => r.gap)[0], 0, 180, 'maior espera entre compras (s)')
      inside(c(r => r.marcos[10_000]!)[0] / 60, 9, 17, 'minutos até 10 mil'); inside(c(r => r.marcos[100_000]!)[0] / 60, 25, 35, 'minutos até 100 mil'); inside(c(r => r.marcos[300_000]!)[0] / 60, 38, 50, 'minutos até 300 mil')
      const g = [0, 1, 2, 3, 4, 5].map(i => med(runs.map(r => r.clique[i] ?? NaN))); for (let i = 1; i < 6; i++) check(Number.isNaN(g[i]!) || g[i]! >= g[i - 1]! * 1.15, `${tag}: gente por clique parada entre ${i * 10 - 10} e ${i * 10} min (${g[i - 1]} para ${g[i]})`)
    } else inside(c(r => r.tGoal)[0] / 60, 35, 100, 'minutos até o fim')
    const fins = CARREIRAS.map(n => fimDe(runs, n)); check(Math.max(...fins) <= Math.min(...fins) * 1.35, `${tag}: carreiras distantes demais: ${fins.map(mmss)}`)
  }
}
/** Pior caso: árvore inteira no máximo desde o primeiro segundo, com o botão sempre apertado. Nem assim a fila some. */
function arvoreCheia() {
  for (const n of CARREIRAS) {
    const levels = Object.fromEntries(UPGRADES.filter(u => !u.excl || u.id === n).map(u => [u.id, u.max])), tempos: number[] = []
    for (let i = 1; i <= 5; i++) {
      Math.random = rng(i); actions.reset(); useGame.setState({ levels, stats: computeStats(levels) }); let t = 0
      while (!useGame.getState().ended && t < LIMIT) { if (!live.held) actions.press(); tick(DT); t += DT }
      tempos.push(t)
    }
    console.log(`Árvore cheia, ${n}, segurando: 1 milhão em ${mmss(Math.min(...tempos))} a ${mmss(Math.max(...tempos))}`)
    check(Math.min(...tempos) >= 270, `árvore cheia (${n}) zera a fila em ${mmss(Math.min(...tempos))}, mínimo 4:30`)
  }
}
const JOGOS = ['misto,barato,', 'misto,valor,', 'pessoa,valor,', 'pessoa,barato,', 'martelo,valor,', 'lento,valor,', 'lento,dono,fila', 'lento,dono,dinheiro', 'lento,dica,fila', 'lento,dica,dinheiro', 'pessoa,dica,fila', 'pessoa,dono,fila', 'paciente,fiel,fila', 'paciente,fiel,dinheiro', 'paciente,valor,', 'segurador,valor,', ...['fila', 'dinheiro', 'braco', 'papel', 'tinta', 'equipe', 'jeitinho', 'cafe', 'sistema', 'expediente'].flatMap(r => [`pessoa,valor,${r}`, `pessoa,fiel,${r}`])]
if (process.argv[2] && process.argv[2] !== 'todos') {
  const [n, e, f] = process.argv[2].split(','); relatar(n!, e as Strategy, f ?? '')
} else { // cada tipo de jogador num processo
  validate(); arvoreCheia()
  await Promise.all(JOGOS.map(j => new Promise<void>(ok => {
    let o = ''; const p = spawn(process.execPath, [process.argv[1]!, j, String(sementes)]); p.stdout.on('data', d => { o += d }); p.stderr.on('data', d => { o += d })
    p.on('close', cod => { console.log(o.split('PROBLEMAS:')[0]!.trimEnd()); if (cod) for (const l of o.split('\n')) if (l.startsWith('- ')) errors.push(l.slice(2)); if (cod && !o.includes('PROBLEMAS')) errors.push(`${j}: ${o.slice(-300)}`); ok() })
  })))
}
Math.random = realRandom
if (errors.length) { console.error('\nPROBLEMAS:\n- ' + errors.join('\n- ')); process.exit(1) }
if (!process.argv[2] || process.argv[2] === 'todos') console.log('\nTudo dentro do alvo.')
