import type { Effect, Poder, Stat, Upgrade } from '../../game/types.ts'
import { DIAS_DE_CASA, SAIDA_CHEFE, BASE_STATS, CHARGE_SECONDS, COOLDOWN_SECONDS, PODERES, RECARGA_SECONDS, computeStats, levaPoder, porClique } from '../../game/engine.ts'

const num = (n: number, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas })
const sinal = (n: number, casas = 1) => (n < 0 ? '−' : '+') + num(Math.abs(n), casas)
const pct = (n: number) => sinal(n * 100) + '%'
const plural = (n: number, um: string, varios: string) => Math.abs(n) < 2 ? um : varios

interface Info {
  nome: string
  de: string  // "+20% <de>"
  em: string  // "×2 <em>"
  soma?: (v: number) => string  // quando a porcentagem sobre a base não é a leitura natural
  valor: (v: number) => string  // valor final, para "atual → próximo"
}
const INFO: Record<Stat, Info> = {
  chargeSpeed: { nome: 'Tempo até o topo', de: 'de velocidade do braço', em: 'na velocidade do braço', valor: v => num(CHARGE_SECONDS / v, 2) + ' s' },
  cooldownSpeed: { nome: 'Troca de papel', de: 'de velocidade para puxar o próximo papel', em: 'na velocidade para puxar o próximo papel', valor: v => num(COOLDOWN_SECONDS / v, 2) + ' s' },
  value: { nome: 'Ganho', de: 'de ganho por atendimento', em: 'no ganho por atendimento', valor: v => '×' + num(v, 2) },
  perfectBonus: { nome: 'Prêmio da perfeita', de: 'de prêmio na carimbada perfeita', em: 'no prêmio da carimbada perfeita', soma: v => `${sinal(v, 2)}× no prêmio da carimbada perfeita`, valor: v => '×' + num(v, 2) },
  perfectWindow: { nome: 'Verde adiantado', de: 'de antecedência no verde', em: 'na antecedência do verde', valor: v => num(v * 100) + '% antes' },
  comboStep: { nome: 'Ganho por combo', de: 'de bônus a cada combo', em: 'no bônus a cada combo', soma: v => `${pct(v)} de ganho a cada combo`, valor: v => pct(v) },
  comboCap: { nome: 'Combo máximo', de: 'de limite de combo', em: 'no limite de combo', soma: v => `${sinal(v)} no limite de combo`, valor: v => num(v) },
  critChance: { nome: 'Chance de crítico', de: 'de chance de crítico, em cima da atual', em: 'na chance de crítico', soma: v => `${pct(v)} de chance de carimbada crítica`, valor: v => num(v * 100) + '%' },
  critMult: { nome: 'Força do crítico', de: 'de força do crítico', em: 'na força do crítico', soma: v => `${sinal(v, 2)}× no ganho do crítico`, valor: v => '×' + num(v, 2) },
  people: { nome: 'Pessoas por carimbada', de: 'de pessoas por carimbada', em: 'nas pessoas por carimbada', soma: v => `${sinal(v)} ${plural(v, 'pessoa', 'pessoas')} por carimbada`, valor: v => num(v) },
  autoRate: { nome: 'Equipe', de: 'de rapidez da equipe', em: 'na rapidez da equipe', soma: v => `${sinal(v, 2)} ${plural(v, 'pessoa atendida', 'pessoas atendidas')} por segundo enquanto você carimba`, valor: v => num(v, 2) + '/s' },
  luck: { nome: 'Sorte', de: 'de sorte com documentos especiais', em: 'na sorte com documentos especiais', valor: v => '×' + num(v, 2) },
  ricochet: { nome: 'Ricochete', de: 'de papéis no ricochete', em: 'nos papéis do ricochete', soma: v => `${sinal(v)} ${plural(v, 'papel extra', 'papéis extras')} por carimbada, cada um leva meia leva`, valor: v => num(v) },
  queuePower: { nome: 'Esvaziar a fila', de: 'de gente levada pelos poderes', em: 'na gente levada pelos poderes', valor: v => '×' + num(v, 2) },
  inkMax: { nome: 'Tinta', de: 'de tinta', em: 'na tinta', soma: v => `${sinal(v)} carimbadas por molhada`, valor: v => num(v) },
  inkSpeed: { nome: 'Molhar o carimbo', de: 'de velocidade para molhar', em: 'na velocidade para molhar', valor: v => num(RECARGA_SECONDS / v, 2) + ' s' },
  freshStamps: { nome: 'Tinta fresca', de: 'de tinta fresca', em: 'na tinta fresca', soma: v => `${sinal(v)} carimbadas em dobro ao molhar com a tinta no fim`, valor: v => num(v) },
  paperMax: { nome: 'Maço', de: 'de papel no maço', em: 'no papel do maço', soma: v => `${sinal(v)} papéis por maço`, valor: v => num(v) },
  paperSpeed: { nome: 'Pegar papel', de: 'de velocidade para pegar papel', em: 'na velocidade para pegar papel', valor: v => num(RECARGA_SECONDS / v, 2) + ' s' },
  packPrize: { nome: 'Prêmio do maço', de: 'de prêmio por maço', em: 'no prêmio do maço', valor: v => '×' + num(v, 2) },
  bossQuestions: { nome: 'Perguntas do Seu Osvaldo', de: 'de perguntas do Seu Osvaldo', em: 'nas perguntas do Seu Osvaldo', valor: v => pct(v).replace('+', '') },
  bossExit: { nome: 'Despedida do Seu Osvaldo', de: 'de pressa para o Seu Osvaldo ir embora', em: 'na pressa do Seu Osvaldo para ir embora', valor: v => num(SAIDA_CHEFE / v, 1) + ' s' },
  bossHelp: { nome: 'Respostas da equipe', de: 'de respostas da equipe', em: 'nas respostas da equipe', soma: v => `A equipe responde ${num(v * 100)}% das perguntas dele por segundo`, valor: v => num(v * 100) + '%/s' },
  frenzyTime: { nome: '16h59', de: 'de duração das 16h59', em: 'na duração das 16h59', soma: v => `${sinal(v)} s de 16h59 no fim de cada dia`, valor: v => num(v) + ' s' },
  dayPay: { nome: 'Prêmio do dia', de: 'de prêmio por dia fechado', em: 'no prêmio por dia fechado', valor: v => '×' + num(v, 2) },
  morning: { nome: 'Ganho da manhã', de: 'de ganho das 8h às 12h', em: 'no ganho das 8h às 12h', soma: v => `${pct(v)} de ganho das 8h às 12h`, valor: v => pct(v) },
  lunch: { nome: 'Ganho no almoço', de: 'de ganho das 12h às 13h', em: 'no ganho das 12h às 13h', soma: v => `${pct(v)} de ganho das 12h às 13h`, valor: v => pct(v) },
  seniority: { nome: 'Tempo de casa', de: 'de ganho por dia de casa', em: 'no ganho por dia de casa', soma: v => `${pct(v)} de ganho por dia de casa, até o dia ${DIAS_DE_CASA}`, valor: v => pct(v) + ' por dia' },
  eventRate: { nome: 'Frequência de eventos', de: 'de frequência de eventos', em: 'na frequência de eventos', valor: v => '×' + num(v, 2) },
}

/** Efeito por nível em português corrente. */
export function textoEfeito(e: Effect): string {
  const i = INFO[e.stat]
  if (e.op === 'mul') return e.value >= 2 ? `×${num(e.value, 2)} ${i.em}` : `${pct(e.value - 1)} ${i.de} (sobre o total)`
  if (i.soma) return i.soma(e.value)
  return `${pct(e.value / (BASE_STATS[e.stat] || 1))} ${i.de}`
}
export const nomeStat = (s: Stat) => INFO[s].nome
export const valorStat = (s: Stat, v: number) => INFO[s].valor(v)

/** Como a melhoria tira gente da fila: a cada carimbada sua, pela equipe ou num poder. null = não tira. */
export type ViaFila = 'clique' | 'equipe' | 'poder'
export function viaFila(u: Upgrade): ViaFila | null {
  if (u.effects.some(e => e.stat === 'people' || e.stat === 'ricochet') && u.id !== 'decreto') return 'clique'
  if (u.effects.some(e => e.stat === 'autoRate')) return 'equipe'
  const p = PODERES[u.id as Poder]
  return u.id === 'decreto' || p?.gente || p?.parte || u.effects.some(e => e.stat === 'queuePower') ? 'poder' : null
}
export const gente = (n: number) => num(n, n < 100 ? 1 : 0)
/** Gente por carimbada agora e com mais um nível desta melhoria. */
export function cliqueCom(u: Upgrade, levels: Record<string, number>): [number, number] {
  const n = levels[u.id] ?? 0
  return [porClique(computeStats(levels)), porClique(computeStats({ ...levels, [u.id]: Math.min(u.max, n + 1) }))]
}
/** Gente que o poder leva por vez, já com mais um nível, e de quantas em quantas carimbadas. */
export function poderCom(u: Upgrade, levels: Record<string, number>): { leva: number; cada: number } | null {
  const p = PODERES[u.id as Poder]; if (!p) return null
  const n = Math.min(u.max, (levels[u.id] ?? 0) + 1)
  return { leva: levaPoder(u.id as Poder, n, computeStats({ ...levels, [u.id]: n })), cada: p.cada }
}
