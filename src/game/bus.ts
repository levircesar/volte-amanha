import type { GameEvents } from './types.ts'
type H<K extends keyof GameEvents> = (p: GameEvents[K]) => void
const map = new Map<string, Set<(p: any) => void>>()
/** Retorna função de cancelamento (use direto como cleanup do useEffect). */
export function on<K extends keyof GameEvents>(k: K, h: H<K>): () => void {
  let s = map.get(k); if (!s) map.set(k, s = new Set()); s.add(h)
  return () => { s!.delete(h) }
}
export function emit<K extends keyof GameEvents>(k: K, p: GameEvents[K]) { map.get(k)?.forEach(h => h(p)) }
