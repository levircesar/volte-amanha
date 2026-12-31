import type { Corrida } from './cofre.ts'

/** O servidor é o backend do Automator, rotas /api/game. */
export const API: string = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001' : 'https://automator.rivelsec.com')).replace(/\/+$/, '')

export interface Jogador { id: string; nome: string; email: string }
export interface SaveRemoto { slot: number; data: any; rev: number }
export interface Estado { jogador: Jogador; saves: SaveRemoto[]; finais: string[]; corridas: Corrida[] }
export interface Envio { saves: { slot: number; data: any; baseRev?: number }[]; finais: string[]; corridas: Corrida[] }
export interface Recibo { saves: { slot: number; ok: boolean; rev: number; data?: any }[] }

export class Falha extends Error {
  status: number; code: string
  constructor(status: number, code: string) { super(code); this.status = status; this.code = code }
}

async function pedir<T>(metodo: string, rota: string, { token, corpo, saindo }: { token?: string; corpo?: unknown; saindo?: boolean } = {}): Promise<T> {
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 10_000)
  try {
    const r = await fetch(`${API}/api/game${rota}`, {
      method: metodo, signal: corte.signal, keepalive: saindo, credentials: 'omit',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    })
    const d = await r.json().catch(() => null)
    if (!r.ok || !d) throw new Falha(r.ok ? 502 : r.status, d?.code ?? 'SEM_RESPOSTA')
    return d as T
  } catch (e) { throw e instanceof Falha ? e : new Falha(0, 'SEM_REDE') } finally { clearTimeout(t) }
}
export const api = {
  trocar: (codigo: string, verificador: string) => pedir<{ token: string; jogador: Jogador }>('POST', '/auth/token', { corpo: { codigo, verificador } }),
  sair: (token: string) => pedir('POST', '/auth/logout', { token, saindo: true }),
  estado: (token: string) => pedir<Estado>('GET', '/me', { token }),
  enviar: (token: string, corpo: Envio, saindo = false) => pedir<Recibo>('POST', '/sync', { token, corpo, saindo }),
  apagarConta: (token: string) => pedir('DELETE', '/me', { token }),
}
