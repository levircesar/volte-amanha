import { create } from 'zustand'
import { emit } from './bus.ts'
import type { ActiveEvent, Boss, Branch, Doc, EventKind, Insumo, Poder, Quality, Rarity, Stat, Upgrade, Visitor } from './types.ts'
import { UPGRADES } from '../content/upgrades.ts'
import { DOCS } from '../content/docs.ts'
import { VISITORS } from '../content/visitors.ts'
import { ABERTURA_FIM, CENAS } from './abertura.ts'
import { FINAIS } from '../content/finais.ts'
import { BOSS_QUESTIONS, MILESTONES } from '../content/texts.ts'
import { PARTIDA, FINAIS_VISTOS, HISTORICO, MAX_CORRIDAS, apagar, chaveEspaco, gravar, ler, novoId, type Corrida } from '../conta/cofre.ts'

export const TOTAL_QUEUE = 1_000_000
/** O Seu Osvaldo volta: em quantos atendidos, com quantas perguntas e quantas carimbadas boas vale o prêmio. O último prêmio banca o Decreto ou o topo de um ramo. */
export const CHEFES = [{ em: 400, hp: 47, premio: 40 }, { em: 30_000, hp: 150, premio: 80 }, { em: 250_000, hp: 280, premio: 120 }, { em: 780_000, hp: 380, premio: 750 }]
/** O Decreto custa tantas vezes o prêmio da última visita: o prêmio paga a maior parte, e quem gastou tudo antes ainda alcança. */
export const DECRETO_PREMIOS = 1.25
export const BOSS_AT = CHEFES[0]!.em
export const CHARGE_SECONDS = 1.3
export const COOLDOWN_SECONDS = 0.4
export const SLAM_SECONDS = 0.05
/** O braço sobe sozinho até 1 e espera ali, no verde. */
export const MAX_CHARGE = 1
/** A partir daqui o clique já carimba; antes, só apressa o braço. */
export const MIN_CHARGE = 0.35
export const BASE_STATS: Record<Stat, number> = {
  chargeSpeed: 1, cooldownSpeed: 1, value: 1, perfectBonus: 3, perfectWindow: 0.08, comboStep: 0.1, comboCap: 10,
  critChance: 0.04, critMult: 5, people: 1, autoRate: 0, luck: 1, ricochet: 0, frenzyTime: 9, eventRate: 1, queuePower: 1,
  inkMax: 12, inkSpeed: 1, freshStamps: 3, paperMax: 16, paperSpeed: 1, packPrize: 1,
  bossQuestions: 1, bossExit: 1, bossHelp: 0, dayPay: 1, morning: 0, lunch: 0, seniority: 0,
}
/** O expediente, em horas. O relógio para às 16h59, dura o que `frenzyTime` mandar, e às 17h o dia fecha. */
export const ABRE = 8, ULTIMO_MINUTO = 16 + 59 / 60, MEIO_DIA = 12, VOLTA_ALMOCO = 13
/** Segundos de jogo entre as 8h e as 16h59. */
export const DIA_SEGUNDOS = 190
/** O que cada dia fechado paga, em carimbadas típicas. */
export const PREMIO_DIA = 7
/** A antiguidade para de crescer aqui. */
export const DIAS_DE_CASA = 15
/** Quanto dura o fechamento: na primeira vez dá para ler com calma. */
export const duracaoFecho = (dia: number) => dia <= 1 ? 4.5 : 2.5
/** Todo quinto dia é sexta-feira de verdade. */
export const ehSexta = (dia: number) => dia % 5 === 0
/** Quem está carimbando sem parar não pula o fechamento sem querer. */
export const TRAVA_FECHO = 0.9
/** Molhar o carimbo e pegar um maço, sem melhorias. Clicar durante a ação apressa. */
export const RECARGA_SECONDS = 0.8
/** Melhorias que fazem cada recarga sozinhas. */
export const AUTO: Record<Insumo, string> = { tinta: 'tintaauto', papel: 'esteira' }
/** Decreto: gente que o clique tira da fila quando ele está pronto, e segundos até ficar pronto de novo. Segurar o botão não encurta a espera. */
export const DECRETO = 10_000, DECRETO_RECARGA = 10
/** Depois do chefão, segundos até ele largar o guichê e a fila destravar. */
export const SAIDA_CHEFE = 7
/** O que cada pergunta poupada ou respondida pela equipe paga no fim, em carimbadas típicas: o mesmo que renderia respondendo na mão (medido no simulador). */
const RESPOSTA_PAGA = 4
/** Com a fila travada ninguém é atendido, mas cada carimbada paga isto a mais: hora extra por aguentar o Seu Osvaldo. */
export const TRAVADA_PAGA = 2
/** Eventos: segundos, cliques para vencer, e o prêmio em carimbadas comuns (coxinha e gente). */
export const EVENTOS: Record<Exclude<EventKind, 'sexta'>, { dura: number; need: number; ganho: number; gente: number }> = {
  sistema: { dura: 15, need: 8, ganho: 14, gente: 8 }, caramelo: { dura: 9, need: 1, ganho: 12, gente: 0 },
  furafila: { dura: 16, need: 6, ganho: 16, gente: 8 }, ventania: { dura: 16, need: 8, ganho: 14, gente: 10 }, telefone: { dura: 18, need: 4, ganho: 16, gente: 8 },
}
/** Quando tinta, papel e carimbo já andam sozinhos, os eventos vêm neste tanto do intervalo: é a hora em que a mão está livre. */
const PRESSA_AUTO = 0.55
/** Depois desta hora não começa evento novo: as 16h59 estão chegando. */
const SEM_EVENTO = 16.5
/** Combo que acende o Carimbo em Chamas. */
export const FOGO_COMBO = 10
/** Poderes: a cada quantas carimbadas, e quantas carimbadas comuns eles valem em gente e em coxinha. */
export const PODERES: Partial<Record<Poder, { cada: number; gente: number; ganho: number; /** parte da fila original, por nível */ parte?: number }>> = {
  aviao: { cada: 4, gente: 1, ganho: 1 }, raio: { cada: 10, gente: 2, ganho: 4 }, caramelo: { cada: 15, gente: 0, ganho: 8 }, gigante: { cada: 25, gente: 5, ganho: 15 },
  // estes só esvaziam a fila: ninguém foi atendido, então quase não pagam
  caixa: { cada: 12, gente: 2, ganho: 0 }, pamonha: { cada: 20, gente: 3, ganho: 0 }, ovni: { cada: 30, gente: 5, ganho: 0 },
  digital: { cada: 40, gente: 0, ganho: 0, parte: 0.0003 }, feriado: { cada: 60, gente: 0, ganho: 0, parte: 0.0003 }, buraco: { cada: 90, gente: 0, ganho: 0, parte: 0.0004 },
}
export const RARITY_MULT: Record<Rarity, number> = { comum: 1, urgente: 3, raro: 10, dourado: 40, amaldicoado: 100 }
const WEIGHT: Record<Rarity, number> = { comum: 80, urgente: 14, raro: 4.5, dourado: 1.2, amaldicoado: 0.3 }

/** Estado por frame, MUTÁVEL e fora do React. Leia em useFrame/rAF; nunca escreva fora deste arquivo. */
export const live = { phase: 'ready' as 'ready' | 'charging' | 'slamming' | 'cooldown' | 'esperando' | 'molhando' | 'pegando', charge: 0, t: 0, held: false, guardado: false, /** molhar ou pegar papel pedido durante a batida */ pedido: null as Insumo | null, /** segundos até o próximo Decreto */ decreto: 0, /** relógio do prólogo */ abertura: 0, /** relógio do fechamento do dia */ fecho: 0, encostou: false, semDoc: false, /** senha de quem está no guichê: a fila inteira sai dela */ senha: 0, /** quem está no guichê já foi carimbado: o próximo papel é da próxima senha */ atendido: false }

/** Números da partida, para o relatório. `parcial`: a partida é de antes de o jogo contar. */
export interface Conta { cliques: number; verdes: number; criticos: number; folhas: number; equipe: number; poderes: number; maiorLeva: number; tintas: number; macos: number; pancadas: number; carinhos: number; parcial: boolean }
const CONTA: Conta = { cliques: 0, verdes: 0, criticos: 0, folhas: 0, equipe: 0, poderes: 0, maiorLeva: 0, tintas: 0, macos: 0, pancadas: 0, carinhos: 0, parcial: false }
const conte = (c: Partial<Conta>) => set({ conta: { ...get().conta, ...c } })
export interface State {
  conta: Conta
  started: boolean; coins: number; earned: number; served: number; stamps: number
  combo: number; bestCombo: number; levels: Record<string, number>; stats: Record<Stat, number>
  /** preço do Decreto, fechado na assinatura (0 = ainda não assinado) */ decretoPreco: number; doc: Doc; event: ActiveEvent | null; boss: Boss | null; /** segundos até o chefão largar o guichê */ saida: number; /** quantas vezes o chefão foi vencido */ chefes: number
  /** Para onde a câmera olha: copa (-1), balcão (0), equipe (1). */
  olhar: -1 | 0 | 1
  /** Carimbadas que restam na tinta e no maço, e quantas ainda pagam dobrado. */
  tinta: number; papel: number; fresca: number
  /** O prólogo está passando: nada de jogo ainda. */
  abertura: boolean
  /** Dia de trabalho (1 é o primeiro) e hora do expediente, de ABRE a ULTIMO_MINUTO. */
  dia: number; hora: number
  /** Deu 17h: o dia está fechando e o jogo espera. */
  fechando: boolean
  /** Ramo da especialidade (mais barato) e o dia em que foi escolhido. */
  foco: Branch | null; focoDia: number
  treeOpen: boolean; ended: boolean;
  /** Final desta partida e os já vistos, que sobrevivem ao recomeço. */
  final: string | null; finais: string[]; muted: boolean; playSeconds: number
}

export function computeStats(levels: Record<string, number>): Record<Stat, number> {
  const add: Partial<Record<Stat, number>> = {}, mul: Partial<Record<Stat, number>> = {}
  for (const u of UPGRADES) {
    const l = levels[u.id] ?? 0; if (!l) continue
    for (const e of u.effects) {
      if (e.op === 'add') add[e.stat] = (add[e.stat] ?? 0) + e.value * l
      else mul[e.stat] = (mul[e.stat] ?? 1) * e.value ** l
    }
  }
  const out = { ...BASE_STATS }
  for (const k of Object.keys(out) as Stat[]) out[k] = (out[k] + (add[k] ?? 0)) * (mul[k] ?? 1)
  out.critChance = Math.min(out.critChance, 0.8); out.perfectWindow = Math.min(out.perfectWindow, 0.24)
  return out
}
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!
let docKey = 0
/** Quem tem a senha n. A fila é uma só: a cena e o motor leem daqui, então quem está em 2º é sempre o próximo. Cada volta embaralha todo mundo, sem repetir o vizinho. */
const voltas = new Map<number, Visitor[]>()
function volta(b: number): Visitor[] {
  let v = voltas.get(b); if (v) return v
  let a = (b + 1) * 0x9e3779b9 | 0; const r = () => { a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((a ^ (a >>> 13)) >>> 0) / 4294967296 }
  v = [...VISITORS]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j]!, v[i]!] }
  // os três últimos da volta anterior não abrem esta
  const fim = b > 0 ? volta(b - 1).slice(-3) : []; for (let i = 0; i < 3; i++) if (fim.includes(v[i]!)) { const j = v.findIndex((x, k) => k > 2 && !fim.includes(x)); [v[i], v[j]] = [v[j]!, v[i]!] }
  if (voltas.size > 64) for (const k of voltas.keys()) if (k < b - 32) voltas.delete(k)
  voltas.set(b, v); return v
}
export const visitanteDaSenha = (n: number) => volta(Math.floor(n / VISITORS.length))[n % VISITORS.length]!
function makeDoc(luck: number): Doc {
  const ws = (Object.keys(WEIGHT) as Rarity[]).map(r => [r, r === 'comum' ? WEIGHT[r] : WEIGHT[r] * luck] as const)
  let n = Math.random() * ws.reduce((s, w) => s + w[1], 0), rarity: Rarity = 'comum'
  for (const [r, w] of ws) { n -= w; if (n <= 0) { rarity = r; break } }
  const visitor = visitanteDaSenha(live.senha)
  return { ...pick(DOCS.filter(d => d.rarity === rarity)), key: ++docKey, protocol: String(Math.floor(Math.random() * 1e7)).padStart(7, '0'), visitor, line: pick(visitor.lines) }
}
const fresh = () => ({
  coins: 0, earned: 0, served: 0, stamps: 0, combo: 0, bestCombo: 0, levels: {} as Record<string, number>, stats: { ...BASE_STATS },
  doc: makeDoc(1), event: null, boss: null, saida: 0, chefes: 0, olhar: 0 as State['olhar'], tinta: BASE_STATS.inkMax, papel: BASE_STATS.paperMax, fresca: 0, treeOpen: false, ended: false, final: null as string | null, playSeconds: 0, conta: { ...CONTA }, dia: 1, hora: ABRE, fechando: false, foco: null as Branch | null, focoDia: 0, decretoPreco: 0,
})
export const useGame = create<State>()(() => ({ ...fresh(), started: false, abertura: false, muted: false, finais: lerFinais() }))
const get = useGame.getState, set = useGame.setState

let ultimoEvento: EventKind | null = null
let ajudaT = 0, nextEvent = 60, bossRetryAt = BOSS_AT, saveT = 0
const MUDO = 'volte-amanha-mudo'
function lerFinais(): string[] { const d = ler(FINAIS_VISTOS); return Array.isArray(d) ? d.filter(x => FINAIS.some(f => f.id === x)) : [] }
export const precoCheio = (u: Upgrade, level: number) => Math.ceil(u.cost * u.growth ** level)
/** Conta para o ramo: o Crachá, os cargos e o Decreto ficam de fora. */
const doRamo = (u: Upgrade) => u.id !== 'raiz' && u.id !== 'decreto' && !u.excl
const NIVEIS_RAMO = UPGRADES.reduce((t, u) => { if (doRamo(u)) t[u.branch] = (t[u.branch] ?? 0) + u.max; return t }, {} as Partial<Record<Branch, number>>)
/** Desconto da especialidade: começa em FOCO_BASE e cresce até FOCO_BASE + FOCO_CRESCE conforme o ramo enche. */
export const FOCO_BASE = 0.45, FOCO_CRESCE = 0.5
/** Parte do ramo já comprada, em níveis (0 a 1). */
export const parteDoRamo = (b: Branch, levels = get().levels) => UPGRADES.reduce((t, u) => t + (u.branch === b && doRamo(u) ? levels[u.id] ?? 0 : 0), 0) / NIVEIS_RAMO[b]!
/** Desconto que este ramo tem (se for a especialidade) ou teria (se virasse). */
export const descontoDoFoco = (b: Branch, levels = get().levels) => FOCO_BASE + FOCO_CRESCE * parteDoRamo(b, levels)
/** O Decreto acompanha a renda de quem chegou até ele; o preço da tabela é o teto. */
const precoDoDecreto = (premio: number) => Math.ceil(Math.min(precoCheio(UPGRADES.find(u => u.id === 'decreto')!, 0), premio * DECRETO_PREMIOS))
/** Preço de agora: a especialidade paga menos. Crachá e cargos não entram; o Decreto tem preço próprio. */
export const upgradeCost = (u: Upgrade, level = get().levels[u.id] ?? 0, levels = get().levels) =>
  u.id === 'decreto' && get().decretoPreco ? get().decretoPreco : get().foco === u.branch && doRamo(u) ? Math.max(1, Math.ceil(precoCheio(u, level) * (1 - descontoDoFoco(u.branch, levels)))) : precoCheio(u, level)
/** No primeiro dia troca à vontade; depois, uma vez por dia. Ramo completo fica: o diploma é para sempre. */
export const podeTrocarFoco = (s: State = get()) => !s.foco || (!ramosCompletos(s.levels).includes(s.foco) && (s.dia <= 1 || s.dia > s.focoDia))
/** O Decreto precisa da assinatura do Seu Osvaldo: só abre depois da última visita dele, com a fila já no fim. */
export const assinado = (u: Upgrade) => u.id !== 'decreto' || get().chefes >= CHEFES.length
export const isUnlocked = (u: Upgrade, levels = get().levels) => !u.requires.length || (levels[u.id] ?? 0) > 0 || (assinado(u) && u.requires.some(r => (levels[r] ?? 0) > 0)) // quem já tem um nível continua subindo, mesmo se o fio mudou de lugar
/** Escolha única: outro do mesmo grupo já foi comprado. */
export const bloqueado = (u: Upgrade, levels = get().levels) => !!u.excl && UPGRADES.some(o => o !== u && o.excl === u.excl && (levels[o.id] ?? 0) > 0)
/** Ramos com todas as melhorias no máximo (carreiras e o Decreto não contam). */
export const ramosCompletos = (levels = get().levels): Branch[] => (['fila', 'dinheiro', 'braco', 'papel', 'tinta', 'equipe', 'jeitinho', 'cafe', 'sistema', 'expediente'] as const).filter(b => UPGRADES.every(u => u.branch !== b || u.excl || u.id === 'decreto' || (levels[u.id] ?? 0) >= u.max))
function decidirFinal(s: State): string {
  const ramos = ramosCompletos(s.levels)
  if (s.foco && ramos.includes(s.foco) && !s.finais.includes(s.foco)) return s.foco // quem seguiu uma linha até o fim vê o final dela primeiro
  if (ramos.length >= 4) return 'tudo'
  // com mais de um ramo completo, vale um final ainda não visto; entre eles, o ramo em que a pessoa mais investiu
  const gasto = (b: Branch) => UPGRADES.reduce((t, u) => { if (u.branch === b && !u.excl && u.id !== 'decreto') for (let l = 0; l < u.max; l++) t += precoCheio(u, l); return t }, 0)
  if (ramos.length) { const porGasto = [...ramos].sort((a, b) => gasto(b) - gasto(a)); return porGasto.find(r => !s.finais.includes(r)) ?? porGasto[0]! }
  return s.levels.caramelo && !UPGRADES.some(u => u.excl && s.levels[u.id]) ? 'caramelo' : 'padrao'
}
export const comboMult = (s: State = get()) => 1 + Math.min(s.combo, s.stats.comboCap) * s.stats.comboStep
/** O Seu Osvaldo está no guichê (ou ainda se despedindo): ninguém é atendido. */
export const filaTravada = (s: State = get()) => !!s.boss || s.saida > 0
export const frenzy = () => get().event?.kind === 'sexta'
/** Ganho extra pela hora: manhã e almoço, para quem investiu no Expediente. */
export const ganhoDaHora = (s: State = get()) => 1 + (s.hora < MEIO_DIA ? s.stats.morning : s.hora < VOLTA_ALMOCO ? s.stats.lunch : 0)
/** Ganho extra por tempo de casa. */
export const antiguidade = (s: State = get()) => 1 + s.stats.seniority * Math.min(s.dia, DIAS_DE_CASA)
export function qualityOf(charge: number, w = get().stats.perfectWindow): Quality {
  return charge >= 1 - w ? 'perfeito' : 'ok' // nunca há erro
}
/** Quanto a sorte e o crítico rendem em média, em relação ao começo do jogo (1). */
export const mediaSorte = (st: Record<Stat, number>) => {
  let peso = 0, valor = 0; for (const r of Object.keys(WEIGHT) as Rarity[]) { const w = WEIGHT[r] * (r === 'comum' ? 1 : st.luck); peso += w; valor += w * RARITY_MULT[r] }
  return valor / peso * (1 + st.critChance * (st.critMult - 1))
}
export const SORTE_INICIAL = mediaSorte(BASE_STATS)
/** Valor típico de uma carimbada boa, para prêmios proporcionais: acompanha todos os ramos, então prêmio nunca vira troco. */
export const typicalGain = (s: State = get()) => s.stats.value * s.stats.perfectBonus * s.stats.people * (1 + Math.floor(s.stats.ricochet) * 0.5) * comboMult(s) * antiguidade(s) * mediaSorte(s.stats) / SORTE_INICIAL

function gainServed(coins: number, people: number) {
  const s = get(); if (filaTravada(s)) people = 0
  const served = Math.min(TOTAL_QUEUE, s.served + people)
  set({ coins: s.coins + coins, earned: s.earned + coins, served })
  for (const m of MILESTONES) if (s.served < m.at && served >= m.at) {
    const gain = Math.ceil(typicalGain() * 6); set({ coins: get().coins + gain, earned: get().earned + gain }) // todo marco paga prêmio
    emit('milestone', { served: m.at, text: m.text }); emit('premio', { gain })
  }
  if (!s.ended && served >= TOTAL_QUEUE) {
    const final = decidirFinal(get()), finais = [...new Set([...get().finais, final])]
    live.held = false; set({ ended: true, treeOpen: false, olhar: 0, boss: null, event: null, final, finais })
    gravar(FINAIS_VISTOS, finais); apagar(PARTIDA); arquivar(final)
    emit('demoEnd', undefined)
  }
}

export const falta = (s: State = get()): Insumo | null => s.papel <= 0 ? 'papel' : s.tinta <= 0 ? 'tinta' : null
export const duracaoRecarga = (tipo: Insumo) => RECARGA_SECONDS / get().stats[tipo === 'tinta' ? 'inkSpeed' : 'paperSpeed']
function iniciarRecarga(tipo: Insumo) { live.phase = tipo === 'tinta' ? 'molhando' : 'pegando'; live.t = 0; live.encostou = false; emit('recarga', tipo) }
function encher(tipo: Insumo, auto: boolean) {
  const s = get(), st = s.stats; let premio = 0
  if (tipo === 'tinta') set({ tinta: Math.round(st.inkMax), fresca: s.tinta <= st.inkMax * 0.34 ? Math.round(st.freshStamps) : s.fresca }) // molhar cedo demais não dá bônus
  else { if (s.levels.maco && s.papel <= 0) { premio = Math.ceil(typicalGain() * st.paperMax / 8 * st.packPrize); gainServed(premio, 0) } set({ papel: Math.round(st.paperMax) }) }
  conte(tipo === 'tinta' ? { tintas: get().conta.tintas + 1 } : { macos: get().conta.macos + 1 })
  emit('recarregou', { tipo, auto, premio })
}
/** Vazio: espera a recarga. Se a pessoa já tinha pedido na batida, começa na hora. */
function esperar() { live.phase = 'esperando'; const p = live.pedido; live.pedido = null; if (p && get()[p] <= 0) iniciarRecarga(p) }
/** Próximo papel; se faltar tinta ou maço, a máquina repõe sozinha ou o jogo espera a recarga. */
function proximoPapel() {
  live.charge = 0; live.t = 0
  if (get().papel <= 0) { if (get().levels[AUTO.papel]) encher('papel', true); else { live.semDoc = true; esperar(); return } }
  live.semDoc = false; if (live.atendido) { live.atendido = false; live.senha++ }
  const doc = makeDoc(get().stats.luck); set({ doc }); emit('newDoc', doc)
  if (get().tinta <= 0) { if (get().levels[AUTO.tinta]) encher('tinta', true); else { esperar(); return } }
  const pedido = live.pedido; live.pedido = null; live.phase = 'ready'
  if (pedido) actions.recarregar(pedido)
}

export const actions = {
  start() { live.phase = 'charging'; live.charge = 1; set({ started: true }); // o primeiro clique já é verde
    emit('newDoc', get().doc) },
  /** Partida nova: passa o prólogo e emenda no jogo. */
  comecar() { live.abertura = 0; live.held = false; set({ started: true, abertura: true, olhar: 0, treeOpen: false }) },
  /** Fim do prólogo, no tempo dele ou porque a pessoa pulou. */
  abrirGuiche() { if (!get().abertura) return; set({ abertura: false }); actions.start() },
  press() {
    const s = get(); if (!s.started || s.abertura || s.treeOpen || s.ended) return
    if (s.fechando) { live.held = true; if (live.fecho >= TRAVA_FECHO) abrirDia(); return }
    live.held = true; conte({ cliques: s.conta.cliques + 1 })
    if (live.phase === 'esperando') { emit('faltou', falta() ?? 'tinta'); return } // recarregar é só no medidor ou na tecla
    if (live.phase === 'molhando' || live.phase === 'pegando') return
    if (get().levels.sinalverde && !(live.phase === 'charging' && qualityOf(live.charge) === 'perfeito')) { live.guardado = true; return } // Sinal Verde: o clique espera o verde, que chega já
    if (live.phase === 'charging') { if (live.charge >= MIN_CHARGE) { live.phase = 'slamming'; live.t = 0; return } live.charge += 0.05 }
    else if (live.phase === 'cooldown') live.t += COOLDOWN_SECONDS * 0.08
    else return
    emit('nudge', undefined)
  },
  /** Molhar ou pegar papel: a tecla (R, F) ou o medidor. Vale antes de acabar, e repetir durante a recarga apressa. */
  recarregar(tipo: Insumo) {
    const s = get(); if (!s.started || s.abertura || s.treeOpen || s.ended || s.fechando || s.levels[AUTO[tipo]]) return
    if (live.phase === (tipo === 'tinta' ? 'molhando' : 'pegando')) { live.t += duracaoRecarga(tipo) * 0.12; emit('nudge', undefined); return }
    if ((live.phase === 'charging' || live.phase === 'ready' || live.phase === 'esperando') && s[tipo] < Math.round(s.stats[tipo === 'tinta' ? 'inkMax' : 'paperMax'])) iniciarRecarga(tipo)
    else if (live.phase === 'esperando') emit('faltou', falta() ?? tipo) // apertou o que já está cheio
    else if (live.phase === 'slamming' || live.phase === 'cooldown') live.pedido = tipo
  },
  release() { live.held = false },
  buy(id: string) {
    const u = UPGRADES.find(x => x.id === id), s = get(); if (!u) return false
    const l = s.levels[id] ?? 0, c = upgradeCost(u, l)
    if (l >= u.max || !isUnlocked(u, s.levels) || bloqueado(u, s.levels) || s.coins < c) { emit('denied', undefined); return false }
    const levels = { ...s.levels, [id]: l + 1 }, estreia = !s.foco && doRamo(u) && !UPGRADES.some(o => doRamo(o) && s.levels[o.id])
    set({ coins: s.coins - c, levels, stats: computeStats(levels), ...(estreia ? { foco: u.branch, focoDia: s.dia } : {}) }); // a primeira melhoria depois do Crachá escolhe a especialidade
    emit('buy', { upgrade: u, level: l + 1 }); save(); return true
  },
  /** Troca a especialidade. Devolve false se hoje não dá mais. */
  especializar(b: Branch) {
    const s = get(); if (s.foco === b || !s.levels.raiz || ramosCompletos(s.levels).includes(b) || !podeTrocarFoco(s)) { emit('denied', undefined); return false }
    set({ foco: b, focoDia: s.dia }); emit('ui', 'click'); save(); return true
  },
  setTree(open: boolean) { live.held = false; set({ treeOpen: open }); emit('ui', open ? 'open' : 'close') },
  virar(d: -1 | 1) { const s = get(); if (!s.started || s.abertura || s.treeOpen || s.ended) return; set({ olhar: Math.max(-1, Math.min(1, s.olhar + d)) as State['olhar'] }) },
  toggleMute() { set({ muted: !get().muted }); try { localStorage.setItem(MUDO, get().muted ? '1' : '0') } catch {} },
  /** Clique no monitor durante 'sistema' ou no Caramelo durante 'caramelo'. */
  hitEvent() {
    const e = get().event; if (!e || e.kind === 'sexta') return
    const hits = e.hits + 1, c = get().conta; set({ event: { ...e, hits } })
    conte({ cliques: c.cliques + 1, ...(e.kind === 'sistema' ? { pancadas: c.pancadas + 1 } : { carinhos: c.carinhos + 1 }) })
    if (e.kind === 'sistema') emit('systemHit', { hits, need: e.need }); else if (e.kind !== 'caramelo') emit('eventHit', { kind: e.kind, hits, need: e.need })
    if (hits >= e.need) endEvent(true)
  },
  startEvent(kind: EventKind) {
    if (get().event || get().boss || get().fechando) return
    const total = kind === 'sexta' ? get().stats.frenzyTime : EVENTOS[kind].dura
    set({ event: { kind, left: total, total, hits: 0, need: kind === 'sexta' ? 1 : EVENTOS[kind].need } }); emit('eventStart', kind)
  },
  startBoss() { if (get().event || get().fechando) return; const tudo = CHEFES[Math.min(get().chefes, CHEFES.length - 1)]!.hp, max = Math.ceil(tudo * get().stats.bossQuestions); ajudaT = 0; set({ boss: { hp: max, max, equipe: tudo - max, left: 60, total: 60, question: pick(BOSS_QUESTIONS) } }); emit('bossStart', undefined) },
  /** Volta ao hub. Partida em andamento fica salva. */
  menu() { live.held = false; if (get().ended) actions.reset(); else save(); set({ started: false, treeOpen: false }) },
  reset() { apagar(PARTIDA); salvo = ''; live.phase = 'charging'; live.charge = 1; live.held = live.guardado = live.semDoc = false; live.pedido = null; live.senha = 0; live.atendido = false; ultimoEvento = null; nextEvent = 60; bossRetryAt = BOSS_AT; autoAcc = desdeCarimbo = 0; set({ ...fresh(), started: true }); emit('newDoc', get().doc) },
}
function endEvent(won: boolean) {
  const e = get().event; if (!e) return
  const p = won && e.kind !== 'sexta' ? EVENTOS[e.kind] : null, gain = p ? Math.ceil(typicalGain() * p.ganho) : 0, people = p ? Math.round(porClique() * p.gente) : 0
  const l = get().levels, auto = l[AUTO.tinta] && l[AUTO.papel] && l.dedo
  set({ event: null }); if (p) gainServed(gain, people)
  if (e.kind !== 'sexta') nextEvent = (66 + Math.random() * 42) / get().stats.eventRate * (auto ? PRESSA_AUTO : 1)
  emit('eventEnd', { kind: e.kind, won, gain, people })
  if (e.kind === 'sexta' && !get().ended) fecharDia()
}
/** 17h: paga o dia e congela o jogo até amanhecer. Nada se perde na virada. */
function fecharDia() {
  const s = get(), gain = Math.ceil(typicalGain(s) * PREMIO_DIA * s.stats.dayPay)
  gainServed(gain, 0); live.fecho = 0; set({ fechando: true, olhar: 0 }); emit('fimDia', { dia: s.dia, gain })
}
function abrirDia() {
  if (!get().fechando) return
  const dia = get().dia + 1; set({ fechando: false, dia, hora: ABRE }); emit('diaNovo', dia); save()
}
/** Nunca o mesmo evento duas vezes seguidas; os novos entram depois que a pessoa já conhece os primeiros. */
function sortearEvento(): EventKind {
  const todos: EventKind[] = get().playSeconds < 240 ? ['sistema', 'caramelo'] : ['sistema', 'caramelo', 'furafila', 'ventania', 'telefone']
  return ultimoEvento = pick(todos.filter(k => k !== ultimoEvento))
}
/** A equipe só trabalha com você: cada carimbada aciona o que ela fez desde a anterior, no máximo EQUIPE_MAX segundos. */
const EQUIPE_MAX = 1.5
let autoAcc = 0, desdeCarimbo = 0
function impact() {
  live.guardado = false
  const travada = filaTravada(); if (!travada) live.atendido = true
  const s = get(), q = qualityOf(live.charge), doc = s.doc, st = s.stats
  const combo = q === 'perfeito' ? s.combo + 1 : Math.max(0, s.combo - 1)
  const crit = q !== 'falhou' && Math.random() < st.critChance
  const rico = q === 'falhou' ? 0 : Math.floor(st.ricochet)
  const people = q === 'falhou' ? 0 : Math.max(1, Math.round(st.people * (1 + rico * 0.5)))
  const mult = (q === 'perfeito' ? st.perfectBonus : q === 'torto' ? 0.5 : 1) * (1 + Math.min(combo, st.comboCap) * st.comboStep) * (crit ? st.critMult : 1) * (frenzy() ? 3 : 1) * (s.levels.fogo && combo >= FOGO_COMBO ? 1.5 : 1) * (s.fresca > 0 ? 2 : 1) * ganhoDaHora(s) * antiguidade(s) * (travada ? TRAVADA_PAGA : 1)
  const gain = q === 'falhou' ? 0 : Math.max(1, Math.round(st.value * RARITY_MULT[doc.rarity] * st.people * (1 + rico * 0.5) * mult))
  set({ combo, bestCombo: Math.max(s.bestCombo, combo), stamps: s.stamps + 1, papel: s.papel - 1, tinta: frenzy() ? s.tinta : s.tinta - 1, fresca: Math.max(0, s.fresca - 1) }) // na Sexta, a tinta não acaba
  autoAcc += st.autoRate * Math.min(desdeCarimbo, EQUIPE_MAX); desdeCarimbo = 0
  const naEquipe = Math.floor(autoAcc), equipe = naEquipe; autoAcc -= naEquipe
  gainServed(gain + naEquipe * st.value * 0.6, people + equipe)
  emit('impact', { quality: q, gain, people: travada ? 0 : people, total: travada ? 0 : people + equipe, crit, combo, rarity: doc.rarity, ricochet: rico, doc })
  poderes(crit, gain)
  // reparte quem saiu da fila: primeiro você, depois a equipe, e o resto foi dos poderes
  const c = get().conta, leva = get().served - s.served, meu = Math.min(people, leva), dela = Math.min(equipe, leva - meu)
  conte({ verdes: c.verdes + (q === 'perfeito' ? 1 : 0), criticos: c.criticos + (crit ? 1 : 0), folhas: c.folhas + meu, equipe: c.equipe + dela, poderes: c.poderes + leva - meu - dela, maiorLeva: Math.max(c.maiorLeva, leva) })
  const b = get().boss
  if (b && q !== 'falhou') {
    const damage = (q === 'perfeito' ? 3 : 1) * (crit ? 2 : 1) + Math.min(combo, 5) * 0.4
    const hp = Math.max(0, b.hp - damage), question = pick(BOSS_QUESTIONS)
    set({ boss: { ...b, hp, question } }); emit('bossHit', { damage, hp, question }); if (hp <= 0) endBoss(true)
  }
  live.phase = 'cooldown'; live.t = 0
}
/** Gente que cada carimbada sua tira da fila, sem contar equipe e poderes. */
export const porClique = (st = get().stats) => Math.max(1, st.people * (1 + Math.floor(st.ricochet) * 0.5))
/** Gente que um poder de nível `n` leva cada vez que dispara. */
/** Quanto os poderes crescem com a gente por carimbada: menos que ela, para a força ficar no clique. */
export const forcaPoder = (st: Record<Stat, number>) => st.people ** 0.75
export const levaPoder = (id: Poder, n: number, st = get().stats) => { const p = PODERES[id]; return id === 'decreto' ? DECRETO : p ? Math.round((p.gente * forcaPoder(st) + (p.parte ?? 0) * n * TOTAL_QUEUE) * st.queuePower) : 0 }
function poderes(crit: boolean, gain: number) {
  const s = get(), travada = filaTravada(s), solta = (id: Poder, people: number, g: number) => { if (travada) people = 0; if (!people && !g) return; gainServed(g, people); emit('poder', { id, people, gain: g }) }
  for (const id of Object.keys(PODERES) as Poder[]) {
    const p = PODERES[id]!
    const n = s.levels[id] ?? 0
    if (n && s.stamps % p.cada === 0) solta(id, levaPoder(id, n), Math.round(p.ganho * s.stats.value * forcaPoder(s.stats) * s.stats.perfectBonus))
  }
  if (s.levels.decreto && live.decreto <= 0 && !travada) { live.decreto = DECRETO_RECARGA; solta('decreto', DECRETO, 0) }
  if (crit && s.levels.chuva) solta('chuva', 0, gain) // o crítico paga em dobro
}
function endBoss(won: boolean) {
  // visita curta não pode render menos: o que a equipe respondeu paga como se fosse carimbado
  const gain = won ? Math.ceil(typicalGain() * (CHEFES[Math.min(get().chefes, CHEFES.length - 1)]!.premio + (get().boss?.equipe ?? 0) * RESPOSTA_PAGA)) : 0
  if (won && get().chefes === CHEFES.length - 1) set({ decretoPreco: precoDoDecreto(gain) })
  set({ boss: null, saida: SAIDA_CHEFE / get().stats.bossExit, chefes: get().chefes + (won ? 1 : 0) }); bossRetryAt = won ? CHEFES[get().chefes]?.em ?? Infinity : get().served + Math.max(100, Math.min(20_000, Math.round(get().served * 0.3)))
  emit('bossEnd', { won, gain }); gainServed(gain, 0)
}
export function tick(rawDt: number) {
  const s = get(); if (!s.started || s.ended) return
  if (s.abertura) {
    const antes = live.abertura, t = live.abertura += Math.min(rawDt, 0.1)
    CENAS.forEach((c, i) => { if (antes < c.em && t >= c.em) emit('abertura', i) })
    if (t >= ABERTURA_FIM) actions.abrirGuiche()
    return
  }
  const dt = Math.min(rawDt, 0.1), speed = frenzy() ? 2 : 1
  if ((saveT += dt) > 5) { saveT = 0; save() }
  if (s.treeOpen) return // árvore ou pausa: tudo espera, inclusive o relógio
  if (s.fechando) { if ((live.fecho += dt) >= duracaoFecho(s.dia)) abrirDia(); return }
  // o relógio da parede para com o Seu Osvaldo no guichê e nas 16h59
  const anda = !filaTravada(s) && !frenzy()
  set({ playSeconds: s.playSeconds + dt, ...(anda ? { hora: Math.min(ULTIMO_MINUTO, s.hora + dt * (ULTIMO_MINUTO - ABRE) / DIA_SEGUNDOS) } : {}) })
  desdeCarimbo += dt; live.decreto = Math.max(0, live.decreto - dt)
  if (live.phase === 'ready') { live.phase = 'charging'; live.charge = 0; emit('charge', undefined) }
  else if (live.phase === 'charging') {
    if ((live.held && s.levels.dedo && live.charge >= 1) || (live.guardado && qualityOf(live.charge) === 'perfeito')) { live.phase = 'slamming'; live.t = 0 } // Dedo de Concursado: segurar carimba sozinho
    live.charge = Math.min(MAX_CHARGE, live.charge + dt * speed * s.stats.chargeSpeed / CHARGE_SECONDS)
  }
  else if (live.phase === 'slamming') { if ((live.t += dt * Math.max(1, s.stats.chargeSpeed / 5)) >= SLAM_SECONDS) impact() }
  else if (live.phase === 'cooldown' && (live.t += dt * speed * s.stats.cooldownSpeed) >= COOLDOWN_SECONDS) {
    proximoPapel()
  }
  else if (live.phase === 'esperando') { /* carimbar não recarrega: ou a pessoa usa o medidor ou a tecla, ou compra Tinta Encanada / Esteira */ if (s.levels[AUTO[falta() ?? 'tinta']]) iniciarRecarga(falta() ?? 'tinta') }
  else if (live.phase === 'molhando' || live.phase === 'pegando') {
    const tipo: Insumo = live.phase === 'molhando' ? 'tinta' : 'papel', d = duracaoRecarga(tipo)
    live.t += dt
    if (!live.encostou && live.t >= d * 0.45) { live.encostou = true; emit('encosta', tipo) }
    if (live.t >= d) {
      encher(tipo, false)
      if (live.semDoc) proximoPapel()
      else if (get().tinta <= 0) live.phase = 'esperando'
      if ((live.phase as string) !== 'esperando') { live.phase = 'charging'; live.charge = 1 } // recompensa: volta já no verde
    }
  }
  const c = get()
  if (c.saida > 0) set({ saida: Math.max(0, c.saida - dt) })
  if (c.boss) { const left = c.boss.left - dt; if (left <= 0) endBoss(false); else {
    // a Bia responde uma vez por segundo, com ou sem carimbada
    const ajuda = c.stats.bossHelp > 0 && (ajudaT += dt) >= 1, damage = ajuda ? c.boss.max * c.stats.bossHelp : 0, hp = Math.max(0, c.boss.hp - damage)
    set({ boss: { ...c.boss, left, hp, equipe: c.boss.equipe + c.boss.hp - hp } })
    if (ajuda) { ajudaT -= 1; emit('bossHit', { damage, hp, question: c.boss.question, ajuda }); if (hp <= 0) endBoss(true) }
  } }
  else if (c.event) { const left = c.event.left - dt; if (left <= 0) endEvent(c.event.kind === 'sexta'); else set({ event: { ...c.event, left } }) }
  else if (c.chefes < CHEFES.length && c.served >= bossRetryAt) actions.startBoss()
  else if (c.saida <= 0 && c.hora >= ULTIMO_MINUTO) actions.startEvent('sexta')
  else if ((nextEvent -= dt) <= 0 && c.hora < SEM_EVENTO) actions.startEvent(sortearEvento())
}
function retrato() { const { decretoPreco, fechando, dia, hora, foco, focoDia, coins, earned, served, stamps, bestCombo, levels, chefes, muted, playSeconds, conta } = get(); return { dia: fechando ? dia + 1 : dia, hora: fechando ? ABRE : hora, foco, focoDia, decretoPreco, conta, coins, earned, served, stamps, bestCombo, levels, chefes, muted, playSeconds, em: Date.now() } }
/** Marca do último automático: parado na pausa, o jogo não regrava a mesma coisa. */
let salvo = ''
export function save() {
  const s = get(); if (s.ended || !s.started) return
  const marca = `${s.playSeconds}|${s.coins}|${s.stamps}|${s.muted}|${s.foco}`
  if (marca !== salvo && gravar(PARTIDA, retrato())) salvo = marca
}
/** Partida concluída vai para o histórico, a mais nova na frente. */
function arquivar(final: string) {
  const { playSeconds, served, stamps, bestCombo, levels, conta } = get(), h = ler(HISTORICO)
  const corrida: Corrida = { id: novoId(), final, em: Date.now(), playSeconds, served, stamps, bestCombo, melhorias: Object.keys(levels).length, conta: { ...conta, dias: get().dia } }
  gravar(HISTORICO, [corrida, ...(Array.isArray(h) ? h : [])].slice(0, MAX_CORRIDAS))
}
/** Põe uma partida guardada no jogo. Devolve false se ela não serve. */
function aplicar(d: any): boolean {
  if (!d?.levels || (d.served ?? 0) >= TOTAL_QUEUE) return false
  salvo = ''
  const { coins = 0, earned = 0, served = 0, stamps = 0, bestCombo = 0, levels, muted = get().muted, playSeconds = 0 } = d, chefes = d.chefes ?? (d.bossBeaten ? 1 : 0) // salvo antigo: um chefão só
  live.phase = 'charging'; live.charge = 1; live.held = live.guardado = live.semDoc = false; live.pedido = null; live.senha = stamps; live.atendido = false; nextEvent = 60; autoAcc = desdeCarimbo = 0
  // salvo de antes do relógio: o dia sai do tempo jogado
  const giro = DIA_SEGUNDOS + BASE_STATS.frenzyTime, dia = d.dia ?? 1 + Math.floor(playSeconds / giro), hora = Math.max(ABRE, Math.min(ULTIMO_MINUTO, d.hora ?? ABRE + (playSeconds % giro) / DIA_SEGUNDOS * (ULTIMO_MINUTO - ABRE)))
  const foco: Branch | null = d.foco in NIVEIS_RAMO ? d.foco : null, focoDia = foco ? d.focoDia ?? 0 : 0
  const stats = computeStats(levels), conta: Conta = { ...CONTA, ...(d.conta ?? { parcial: stamps > 0 }) }
  set({ ...fresh(), conta, coins, earned, served, stamps, bestCombo, levels, muted, playSeconds, dia, hora, foco, focoDia, chefes, stats, tinta: Math.round(stats.inkMax), papel: Math.round(stats.paperMax) })
  if (chefes >= CHEFES.length) set({ decretoPreco: d.decretoPreco || precoDoDecreto(typicalGain() * CHEFES.at(-1)!.premio) }) // salvo de antes do preço na assinatura
  bossRetryAt = Math.max(CHEFES[chefes]?.em ?? Infinity, served)
  return true
}
export function load() { const som = ler(MUDO, ''); const d = ler(PARTIDA); if (d && !aplicar(d)) apagar(PARTIDA); if (som !== null) set({ muted: som === 1 }) } // o som vale para o navegador, não para a partida
/** Relê tudo do cofre e volta ao início: ao abrir o jogo e quando a conta troca. */
export function reabrir() {
  live.phase = 'charging'; live.charge = 1; live.held = live.guardado = live.semDoc = false; live.pedido = null; live.senha = 0; live.atendido = false
  ultimoEvento = null; nextEvent = 60; bossRetryAt = BOSS_AT; autoAcc = desdeCarimbo = 0; salvo = ''
  set({ ...fresh(), started: false, abertura: false, finais: lerFinais() }); load()
}

/** Salvamentos feitos à mão. Ficam no cofre (e na conta, se houver), separados do automático, e sobrevivem a "Novo jogo". */
export const ESPACOS = 3
export interface Salvo { espaco: number; em: number; served: number; playSeconds: number; melhorias: number }
export const resumir = (d: any, espaco: number): Salvo | null => d?.levels ? { espaco, em: d.em ?? 0, served: d.served ?? 0, playSeconds: d.playSeconds ?? 0, melhorias: Object.keys(d.levels).length } : null
/** Um item por espaço; null = vazio. */
export function listarSalvos(): (Salvo | null)[] {
  return Array.from({ length: ESPACOS }, (_, i) => resumir(ler(chaveEspaco(i + 1)), i + 1))
}
/** Guarda a partida atual no espaço (por cima do que houver). Devolve false se o navegador recusar. */
export function salvarEm(espaco: number): boolean {
  if (get().ended || espaco < 1 || espaco > ESPACOS) return false
  return gravar(chaveEspaco(espaco), retrato())
}
/** Troca a partida atual pela do espaço e já entra no jogo. */
export function carregarDe(espaco: number): boolean {
  const d = ler(chaveEspaco(espaco)); if (!d || !aplicar({ ...d, muted: get().muted })) return false // o som fica como está agora
  actions.start(); save(); return true
}
export function apagarSalvo(espaco: number) { apagar(chaveEspaco(espaco)) }
export function fmt(n: number): string {
  if (n < 1000) return String(Math.floor(n))
  const u = ['', ' mil', ' mi', ' bi', ' tri', ' qua', ' qui', ' sex', ' set', ' oct']; let i = Math.min(u.length - 1, Math.floor(Math.log10(n) / 3))
  if (i < u.length - 1 && n / 1000 ** i >= 999.95) i++
  return (n / 1000 ** i).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + u[i]
}
