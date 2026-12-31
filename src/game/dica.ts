import type { Stat, Upgrade } from './types.ts'
import { AUTO, CHARGE_SECONDS, COOLDOWN_SECONDS, DIA_SEGUNDOS, PREMIO_DIA, PODERES, RECARGA_SECONDS, SLAM_SECONDS, SORTE_INICIAL, TOTAL_QUEUE, antiguidade, bloqueado, computeStats, forcaPoder, isUnlocked, mediaSorte, porClique, upgradeCost, type State } from './engine.ts'
import { UPGRADES } from '../content/upgrades.ts'

/** Jogador de referência: quanto acerta o verde e que parte do tempo está carimbando. É de propósito um jogador calmo: quem precisa da dica é ele. */
const ACERTA = 0.4, ATIVO = 0.45, SEGURANDO = 0.9
/** Cada tanto de espera (segundos) juntando para uma melhoria pesa como o preço dela outra vez. */
const ESPERA = 60
/** O Decreto ganha de tudo quando falta menos que isto (segundos) para ele. */
const JUNTA = 180

/** Coxinhas por segundo que estes números rendem, em média. */
export function renda(st: Record<Stat, number>, lv: Record<string, number>, s: State): number {
  const acerta = lv.dedo ? SEGURANDO : ACERTA // com o Dedo de Concursado, segurar já solta no verde
  const combo = 1 + (acerta > 0.5 ? st.comboCap : Math.min(acerta / (1 - acerta), st.comboCap)) * st.comboStep, gente = st.value * st.people * (1 + Math.floor(st.ricochet) * 0.5)
  const chuva = lv.chuva ? (1 + st.critChance * (st.critMult * 2 - 1)) / (1 + st.critChance * (st.critMult - 1)) : 1, fogo = lv.fogo && acerta > 0.5 ? 1.5 : 1
  const cada = (acerta * st.perfectBonus * combo + 1 - acerta) * gente * mediaSorte(st) * chuva * fogo * (1 + Math.min(1, st.freshStamps / st.inkMax))
  /** O mesmo `typicalGain` do motor: é nele que o maço e o dia pagam. */
  const tipico = gente * st.perfectBonus * combo * mediaSorte(st) / SORTE_INICIAL
  const ciclo = (acerta * (1 - st.perfectWindow) + (1 - acerta) * 0.35) * CHARGE_SECONDS / st.chargeSpeed + (lv.dedo ? 0.05 : 0.2) + SLAM_SECONDS + COOLDOWN_SECONDS / st.cooldownSpeed
    + (lv[AUTO.tinta] ? 0 : (RECARGA_SECONDS / st.inkSpeed * 0.7 + 0.2) / st.inkMax) + (lv[AUTO.papel] ? 0 : (RECARGA_SECONDS / st.paperSpeed * 0.7 + 0.2) / st.paperMax)
  const horas = (1 + st.frenzyTime * 5 / DIA_SEGUNDOS) * (1 + st.morning * 0.44 + st.lunch * 0.11)
  return ((cada * horas + (lv.maco ? tipico * st.packPrize / 8 : 0)) / ciclo * ATIVO + tipico * st.dayPay * PREMIO_DIA / DIA_SEGUNDOS) * antiguidade({ ...s, stats: st }) + st.autoRate * st.value * 0.6
}

/** Gente por segundo, contando equipe e poderes. */
export function vazao(st: Record<Stat, number>, lv: Record<string, number>): number {
  const ciclo = (1 - st.perfectWindow) * CHARGE_SECONDS / st.chargeSpeed + (lv.dedo ? 0 : 0.15) + SLAM_SECONDS + COOLDOWN_SECONDS / st.cooldownSpeed
  let leva = porClique(st)
  for (const [id, p] of Object.entries(PODERES)) if (lv[id]) leva += (p.gente * forcaPoder(st) + (p.parte ?? 0) * lv[id]! * TOTAL_QUEUE) * st.queuePower / p.cada
  return (leva / ciclo + st.autoRate) * ATIVO
}

/** A compra que mais acelera a partida pelo preço: conta coxinha e fila andando. Pode ser uma para a qual vale juntar, desde que perto. Cargo fica de fora: é escolha, não conta. */
export function melhorCompra(s: State): Upgrade | null {
  if (!s.levels.raiz) return null
  const ganho = renda(s.stats, s.levels, s), gente = vazao(s.stats, s.levels); let melhor: Upgrade | null = null, menor = Infinity
  for (const u of UPGRADES) {
    const n = s.levels[u.id] ?? 0
    if (n >= u.max || u.excl || !isUnlocked(u, s.levels) || bloqueado(u, s.levels)) continue
    const custo = upgradeCost(u, n, s.levels), falta = Math.max(0, custo - s.coins) / ganho, lv = { ...s.levels, [u.id]: n + 1 }, st = computeStats(lv)
    if (u.id === 'decreto') { if (falta < JUNTA) return u; continue }
    const melhora = Math.max(renda(st, lv, s) / ganho, 1 + (vazao(st, lv) / gente - 1) * 0.7) - 1
    const nota = custo * (1 + falta / ESPERA) * (1 + 0.3 / Math.max(melhora, 0.01))
    if (nota < menor) { menor = nota; melhor = u }
  }
  return melhor
}
