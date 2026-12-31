/** Onde o jogo guarda as coisas no navegador. Sem conta, nas chaves de sempre; com conta, numa cópia só dela,
 *  para a partida de quem joga sem entrar nunca se misturar com a de ninguém. Quem envia ao servidor é index.ts. */
export const PARTIDA = 'volte-amanha-v1', FINAIS_VISTOS = 'volte-amanha-finais', HISTORICO = 'volte-amanha-historico'
/** Partidas concluídas que ficam na ficha. */
export const MAX_CORRIDAS = 100
/** Uma partida concluída. */
export interface Corrida { id: string; final: string; em: number; playSeconds: number; served: number; stamps: number; bestCombo: number; melhorias: number; conta: Record<string, number | boolean> }

/** 0 é o salvamento automático; de 1 em diante, as gavetas. */
export const chaveEspaco = (n: number) => n ? `volte-amanha-salvo-${n}` : PARTIDA

let dono = ''
const prefixo = (id: string) => `va-conta-${id}:`
const nome = (chave: string, de: string) => de ? prefixo(de) + chave : chave
export const donoAtual = () => dono
export function trocarDono(id: string) { dono = id }

let avisar: (chave: string) => void = () => {}
/** Um ouvinte só: a sincronização. */
export function aoMudar(f: (chave: string) => void) { avisar = f }

export function ler(chave: string, de = dono): any { try { return JSON.parse(localStorage.getItem(nome(chave, de)) ?? 'null') } catch { return null } }
/** `quieto`: veio do servidor, não precisa voltar para lá. Devolve false se o navegador recusar. */
export function gravar(chave: string, valor: unknown, { de = dono, quieto = false } = {}): boolean {
  try { localStorage.setItem(nome(chave, de), JSON.stringify(valor)) } catch { return false }
  if (!quieto && de === dono) avisar(chave)
  return true
}
export function apagar(chave: string, { de = dono, quieto = false } = {}) {
  try { const k = nome(chave, de); if (localStorage.getItem(k) === null) return; localStorage.removeItem(k) } catch { return }
  if (!quieto && de === dono) avisar(chave)
}
/** Tira deste navegador a cópia de uma conta. */
export function esvaziar(id: string) {
  if (!id) return
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(prefixo(id))) localStorage.removeItem(k) } catch {}
}
export function novoId(): string {
  if (crypto.randomUUID) return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6]! & 15 | 64; b[8] = b[8]! & 63 | 128
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('')
}
