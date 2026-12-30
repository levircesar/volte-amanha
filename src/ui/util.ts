import { useSyncExternalStore } from 'react'
import { emit } from '../game/bus.ts'
import { TOTAL_QUEUE, type State } from '../game/engine.ts'
import type { Rarity } from '../game/types.ts'

export const clique = () => emit('ui', 'click')
export const sorteia = <T,>(a: readonly T[]): T | undefined => a[Math.floor(Math.random() * a.length)]
export const inteiro = (n: number) => Math.floor(n).toLocaleString('pt-BR')
export const num = (n: number, casas = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas })

export function useMedia(q: string) {
  return useSyncExternalStore(
    cb => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) },
    () => matchMedia(q).matches,
  )
}
export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function duracao(seg: number): string {
  if (!Number.isFinite(seg)) return 'uma eternidade'
  const s = Math.floor(seg)
  if (s < 60) return `${s} s`
  if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`
  const h = Math.floor(s / 3600)
  if (h < 24) return `${h} h ${Math.floor(s % 3600 / 60)} min`
  const d = Math.floor(h / 24)
  return `${inteiro(d)} ${d === 1 ? 'dia' : 'dias'} e ${h % 24} h`
}

export const RARIDADE: Record<Rarity, string> = { comum: '', urgente: 'Urgente', raro: 'Raro', dourado: 'Dourado', amaldicoado: 'Amaldiçoado' }

/** O navegador deixa guardar a partida? Aba anônima costuma dizer que sim e apagar ao fechar: isso só o texto do hub avisa. */
export const guarda = (() => { try { const k = 'volte-amanha-teste'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true } catch { return false } })()
/** Parte da fila já atendida. Nunca arredonda para 100% antes da hora. */
export const porcento = (n: number) => { const p = n / TOTAL_QUEUE * 100, f = p < 1 ? 100 : 10; return num(Math.floor(p * f) / f) + '%' }
export const dataHora = (ms: number) => ms ? new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Sem data'
export const temPartida = (s: State) => s.stamps > 0 || Object.keys(s.levels).length > 0
