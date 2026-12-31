import type { Stat, Upgrade } from './types.ts'
import { CHARGE_SECONDS, COOLDOWN_SECONDS, DIA_SEGUNDOS, PREMIO_DIA, PODERES, RECARGA_SECONDS, SLAM_SECONDS, TOTAL_QUEUE, antiguidade, bloqueado, computeStats, forcaPoder, isUnlocked, mediaSorte, porClique, upgradeCost, type State } from './engine.ts'
import { UPGRADES } from '../content/upgrades.ts'

/** Jogador de referência: quanto acerta o verde e que parte do tempo está carimbando. É de propósito um jogador calmo: quem precisa da dica é ele. */
const ACERTA = 0.4, ATIVO = 0.45
/** Cada tanto de espera (segundos) juntando para uma melhoria pesa como o preço dela outra vez. */
const ESPERA = 60
/** O Decreto ganha de tudo quando falta menos que isto (segundos) para ele. */
const JUNTA = 180

/** Coxinhas por segundo que estes números rendem, em média. */
export function renda(st: Record<Stat, number>, s: State): number {
  const combo = 1 + Math.min(ACERTA / (1 - ACERTA), st.comboCap) * st.comboStep
  const cada = (ACERTA * st.perfectBonus * combo + 1 - ACERTA) * st.value * mediaSorte(st) * st.people * (1 + Math.floor(st.ricochet) * 0.5)
  const ciclo = (ACERTA * (1 - st.perfectWindow) + (1 - ACERTA) * 0.35) * CHARGE_SECONDS / st.chargeSpeed + 0.2 + SLAM_SECONDS + COOLDOWN_SECONDS / st.cooldownSpeed
    + (RECARGA_SECONDS / st.inkSpeed * 0.7 + 0.2) / st.inkMax + (RECARGA_SECONDS / st.paperSpeed * 0.7 + 0.2) / st.paperMax
  const carimbando = cada / ciclo * ATIVO * (1 + st.packPrize / 8) * (1 + st.frenzyTime * 5 / DIA_SEGUNDOS) * (1 + st.morning * 0.44 + st.lunch * 0.11) * antiguidade({ ...s, stats: st })
  return carimbando + cada * st.dayPay * PREMIO_DIA / DIA_SEGUNDOS + st.autoRate * st.value * 0.6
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
  const ganho = renda(s.stats, s), gente = vazao(s.stats, s.levels); let melhor: Upgrade | null = null, menor = Infinity
  for (const u of UPGRADES) {
    const n = s.levels[u.id] ?? 0
    if (n >= u.max || u.excl || !isUnlocked(u, s.levels) || bloqueado(u, s.levels)) continue
    const custo = upgradeCost(u, n, s.levels), falta = Math.max(0, custo - s.coins) / ganho, lv = { ...s.levels, [u.id]: n + 1 }, st = computeStats(lv)
    if (u.id === 'decreto') { if (falta < JUNTA) return u; continue }
    const melhora = Math.max(renda(st, s) / ganho, 1 + (vazao(st, lv) / gente - 1) * 0.7) - 1
    const nota = custo * (1 + falta / ESPERA) * (1 + 0.3 / Math.max(melhora, 0.01))
    if (nota < menor) { menor = nota; melhor = u }
  }
  return melhor
}
