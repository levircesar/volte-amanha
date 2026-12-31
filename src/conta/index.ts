import { create } from 'zustand'
import { ESPACOS, reabrir, resumir, save, useGame, type Salvo } from '../game/engine.ts'
import { API, api, Falha, type Envio, type Estado, type Jogador } from './api.ts'
import { PARTIDA, FINAIS_VISTOS, HISTORICO, MAX_CORRIDAS, aoMudar, apagar, chaveEspaco, donoAtual, esvaziar, gravar, ler, trocarDono, type Corrida } from './cofre.ts'

/** A conta do jogador. O navegador continua sendo a verdade de quem está jogando: tudo é gravado aqui primeiro e
 *  enviado depois, então ficar sem internet nunca para o jogo. */
export type { Corrida, Jogador }
/** Duas partidas diferentes e só um "Continuar". `aparelho`: a conta andou em outro lugar; `anonimo`: a pessoa jogou aqui antes de entrar. */
export interface Conflito { origem: 'anonimo' | 'aparelho'; aqui: Salvo; conta: Salvo }
interface Conta { jogador: Jogador | null; situacao: 'anonimo' | 'buscando' | 'enviando' | 'salvo' | 'offline' | 'vencida'; escolheu: boolean; conflito: Conflito | null; historico: Corrida[]; erro: string | null }

const SESSAO = 'volte-amanha-conta', ANONIMO = 'volte-amanha-anonimo', META = 'meta', IDA = 'volte-amanha-ida'
const PRESSA = 1500, CALMA = 30_000

export const temLogin = (() => { try { localStorage.setItem(SESSAO + '-t', '1'); localStorage.removeItem(SESSAO + '-t'); return !!crypto.subtle } catch { return false } })()

interface Sessao { token: string; jogador: Jogador }
let sessao: Sessao | null = null
/** O que falta enviar. `rev`: versão do servidor em que o automático daqui se baseia; `enviados`: salvamentos nossos cuja resposta pode ter se perdido. */
interface Meta { rev: number; enviados: number[]; pend: number[]; finais: boolean; corridas: string[]; importar: boolean }
const meta = (): Meta => ({ rev: 0, enviados: [], pend: [], finais: false, corridas: [], importar: false, ...ler(META) })
const anotar = (m: Partial<Meta>) => gravar(META, { ...meta(), ...m }, { quieto: true })
const marcar = (n: number, sim: boolean) => { const p = meta().pend.filter(x => x !== n); anotar({ pend: sim ? [...p, n] : p }) }
const pendente = () => { const m = meta(); return m.pend.length > 0 || m.finais || m.corridas.length > 0 }

const historico = (): Corrida[] => { const h = ler(HISTORICO); return Array.isArray(h) ? h : [] }
const lista = (x: unknown): string[] => Array.isArray(x) ? x.map(String) : []
const vale = (d: any) => !!d?.levels && ((d.stamps ?? 0) > 0 || Object.keys(d.levels).length > 0)
const jogando = () => useGame.getState().started

export const useConta = create<Conta>()(() => ({ jogador: null, situacao: 'anonimo', escolheu: false, conflito: null, historico: [], erro: null }))
const set = useConta.setState

/** Partida da conta que não bate com a daqui, à espera da pessoa voltar ao início para escolher. */
let disputa: { origem: Conflito['origem']; data: any; rev: number } | null = null
let buscou = false, relogio = 0, prazo = 0, voo: Promise<void> | null = null, recarregar = false

function agendar(ms: number) {
  if (!sessao) return
  const quando = Date.now() + ms
  if (relogio && prazo <= quando) return
  clearTimeout(relogio); prazo = quando
  relogio = window.setTimeout(() => { relogio = 0; void (buscou ? enviar() : buscar()) }, ms)
}

aoMudar(chave => {
  if (chave === HISTORICO) set({ historico: historico() })
  if (!donoAtual()) return
  if (chave === FINAIS_VISTOS) anotar({ finais: true })
  else if (chave === HISTORICO) { const id = historico()[0]?.id; if (id) anotar({ corridas: [...new Set([...meta().corridas, id])] }) }
  else for (let n = 0; n <= ESPACOS; n++) if (chave === chaveEspaco(n)) marcar(n, true)
  agendar(chave === PARTIDA ? CALMA : PRESSA)
})

function falhou(e: unknown) {
  if (e instanceof Falha && e.status === 401) { clearTimeout(relogio); relogio = 0; set({ situacao: 'vencida' }); return }
  set({ situacao: 'offline' }); agendar(CALMA)
}

/** A versão do servidor para o automático mudou sem ser por aqui. */
function acertar(data: any, rev: number) {
  const m = meta(), local = ler(PARTIDA), falta = m.pend.includes(0)
  if (rev === m.rev) return
  if (!data) { anotar({ rev }); if (!falta && !jogando()) apagar(PARTIDA, { quieto: true }); return }
  if (m.enviados.includes(data.em)) { anotar({ rev }); if (local?.em === data.em) marcar(0, false); return }
  if (!jogando() && (!local || !falta)) { adotar(data, rev); return }
  disputa = { origem: 'aparelho', data, rev }; publicar()
}
function adotar(data: any, rev: number) { if (gravar(PARTIDA, data, { quieto: true })) { anotar({ rev }); marcar(0, false) } }

/** A pergunta só aparece no início: no meio da partida ninguém é interrompido. */
function publicar() {
  if (!disputa || jogando()) return
  const aqui = disputa.origem === 'anonimo' ? ler(PARTIDA, '') : ler(PARTIDA), conta = disputa.origem === 'anonimo' ? ler(PARTIDA) : disputa.data
  const a = resumir(aqui, 0), c = resumir(conta, 0)
  if (a && c) { set({ conflito: { origem: disputa.origem, aqui: a, conta: c } }); return }
  if (!a && disputa.origem === 'aparelho') { adotar(disputa.data, disputa.rev); reabrir() }
  disputa = null; set({ conflito: null })
}
export function resolver(qual: 'aqui' | 'conta') {
  const d = disputa; if (!d) return
  disputa = null; set({ conflito: null })
  if (d.origem === 'anonimo') { if (qual === 'aqui' && gravar(PARTIDA, ler(PARTIDA, ''))) apagar(PARTIDA, { de: '' }) }
  else if (qual === 'conta') adotar(d.data, d.rev)
  else { anotar({ rev: d.rev }); marcar(0, true) }
  reabrir(); agendar(0)
}

function receber(e: Estado) {
  for (const s of e.saves) {
    if (s.slot === 0) { acertar(s.data, s.rev); continue }
    if (s.slot > ESPACOS || meta().pend.includes(s.slot)) continue
    if (s.data) gravar(chaveEspaco(s.slot), s.data, { quieto: true }); else apagar(chaveEspaco(s.slot), { quieto: true })
  }
  const meus = lista(ler(FINAIS_VISTOS)), todos = [...new Set([...e.finais, ...meus])]
  gravar(FINAIS_VISTOS, todos, { quieto: true })
  if (todos.length > e.finais.length) anotar({ finais: true })
  juntar(e.corridas)
  if (meta().importar) { importar(); anotar({ importar: false }) }
  if (jogando()) useGame.setState({ finais: lista(ler(FINAIS_VISTOS)) }); else reabrir()
}
function juntar(novas: Corrida[]) {
  const por = new Map([...historico(), ...novas].map(c => [c.id, c]))
  gravar(HISTORICO, [...por.values()].sort((a, b) => b.em - a.em).slice(0, MAX_CORRIDAS), { quieto: true }); set({ historico: historico() })
}
/** Quem jogou antes de entrar leva tudo para a conta. O que não couber continua guardado fora dela. */
function importar() {
  const de = '', finais = lista(ler(FINAIS_VISTOS, de)), h = ler(HISTORICO, de)
  if (finais.length && gravar(FINAIS_VISTOS, [...new Set([...lista(ler(FINAIS_VISTOS)), ...finais])])) apagar(FINAIS_VISTOS, { de })
  if (Array.isArray(h) && h.length) { juntar(h); anotar({ corridas: [...new Set([...meta().corridas, ...h.map((c: Corrida) => c.id)])] }); apagar(HISTORICO, { de }) }
  const gavetas = Array.from({ length: ESPACOS }, (_, i) => i + 1)
  for (const n of gavetas) {
    const d = ler(chaveEspaco(n), de); if (!d?.levels) continue
    const livre = [n, ...gavetas].find(g => !ler(chaveEspaco(g))?.levels)
    if (livre && gravar(chaveEspaco(livre), d)) apagar(chaveEspaco(n), { de })
  }
  const d = ler(PARTIDA, de); if (!vale(d) || disputa) return
  if (!vale(ler(PARTIDA))) { if (gravar(PARTIDA, d)) apagar(PARTIDA, { de }) }
  else { disputa = { origem: 'anonimo', data: null, rev: 0 }; publicar() }
}

async function buscar() {
  const s = sessao; if (!s) return
  if (!jogando() && useConta.getState().situacao !== 'offline') set({ situacao: 'buscando' }) // tentativa de novo não trava o início
  try {
    const e = await api.estado(s.token); if (sessao !== s) return
    s.jogador = e.jogador; guardarSessao(s); buscou = true
    receber(e); set({ jogador: e.jogador, situacao: 'salvo' })
    if (pendente()) await enviar()
  } catch (e) { if (sessao === s) falhou(e) }
}

function enviar(saindo = false): Promise<void> {
  if (voo && !saindo) return voo.then(() => pendente() && useConta.getState().situacao === 'salvo' ? enviar() : undefined)
  const p = mandar(saindo).finally(() => { if (voo === p) voo = null })
  return voo = p
}
async function mandar(saindo: boolean) {
  const s = sessao; if (!s || useConta.getState().situacao === 'vencida') return
  const m = meta(), h = historico()
  const corpo: Envio = {
    saves: m.pend.filter(n => n > 0 || disputa?.origem !== 'aparelho').map(n => ({ slot: n, data: ler(chaveEspaco(n)), ...(n ? {} : { baseRev: m.rev }) })),
    finais: m.finais ? lista(ler(FINAIS_VISTOS)) : [], corridas: h.filter(c => m.corridas.includes(c.id)),
  }
  if (!corpo.saves.length && !corpo.finais.length && !corpo.corridas.length) return
  const auto = corpo.saves.find(x => x.slot === 0)
  if (auto?.data) anotar({ enviados: [...m.enviados, auto.data.em].slice(-12) })
  set({ situacao: 'enviando' })
  try {
    const r = await api.enviar(s.token, corpo, saindo); if (sessao !== s) return
    for (const x of r.saves) {
      const foi = corpo.saves.find(y => y.slot === x.slot)
      if (!x.ok) { acertar(x.data, x.rev); if (!disputa) agendar(PRESSA); if (!jogando()) reabrir(); continue }
      if (x.slot === 0) anotar({ rev: Math.max(meta().rev, x.rev) })
      if ((ler(chaveEspaco(x.slot))?.em ?? null) === (foi?.data?.em ?? null)) marcar(x.slot, false)
    }
    const depois = meta(), idas = new Set(corpo.corridas.map(c => c.id))
    anotar({ corridas: depois.corridas.filter(id => !idas.has(id)), finais: depois.finais && lista(ler(FINAIS_VISTOS)).length > corpo.finais.length })
    set({ situacao: 'salvo' }); if (pendente() && !disputa) agendar(CALMA)
  } catch (e) { if (sessao === s) falhou(e) }
}

const guardarSessao = (s: Sessao) => { try { localStorage.setItem(SESSAO, JSON.stringify(s)) } catch {} }
function abrirSessao(s: Sessao) { sessao = s; trocarDono(s.jogador.id); buscou = false; disputa = null; set({ jogador: s.jogador, situacao: 'buscando', historico: historico(), conflito: null }) }
function fecharSessao() {
  const id = sessao?.jogador.id ?? ''
  clearTimeout(relogio); relogio = 0; sessao = null; disputa = null; trocarDono(''); esvaziar(id)
  try { localStorage.removeItem(SESSAO) } catch {}
  set({ jogador: null, situacao: 'anonimo', conflito: null, escolheu: true, historico: historico() }); reabrir()
}

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
/** Vai ao Google e volta para esta mesma página, com um código no #. */
export async function entrar() {
  if (!temLogin) return
  save()
  const verificador = b64(crypto.getRandomValues(new Uint8Array(32)))
  const desafio = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))))
  try { sessionStorage.setItem(IDA, verificador) } catch { set({ erro: 'Este navegador não deixa entrar com o Google. Dá para jogar como anônimo.' }); return }
  location.assign(`${API}/api/game/auth/start?${new URLSearchParams({ desafio, volta: location.origin + location.pathname + location.search })}`)
}
export function jogarAnonimo(lembrar = true) { if (lembrar) try { localStorage.setItem(ANONIMO, '1') } catch {}; set({ escolheu: true }) }
export const limparErro = () => set({ erro: null })

/** Devolve false se ainda há coisa que não chegou ao servidor; com `forcar`, sai mesmo assim. */
export async function sair(forcar = false): Promise<boolean> {
  const s = sessao; if (!s) return true
  if (!forcar) { save(); await (buscou ? enviar() : buscar()); if (pendente() || disputa) return false }
  api.sair(s.token).catch(() => {}); fecharSessao(); return true
}
export async function apagarConta(): Promise<boolean> {
  const s = sessao; if (!s) return true
  try { await voo; await api.apagarConta(s.token); fecharSessao(); return true }
  catch (e) { if (e instanceof Falha && e.status === 401) set({ situacao: 'vencida' }); set({ erro: 'Não deu para apagar a conta agora. Tente de novo daqui a pouco.' }); return false }
}

async function concluirEntrada(codigo: string) {
  let verificador: string | null = null
  try { verificador = sessionStorage.getItem(IDA); sessionStorage.removeItem(IDA) } catch {}
  if (!verificador) { set({ erro: 'A entrada se perdeu no caminho. Tente de novo.' }); return }
  const antes = useConta.getState().situacao; set({ situacao: 'buscando' })
  try {
    const r = await api.trocar(codigo, verificador), s = { token: r.token, jogador: r.jogador }
    guardarSessao(s); abrirSessao(s); anotar({ importar: true }); reabrir()
  } catch { set({ situacao: antes, erro: 'O Google respondeu, mas a entrada não foi concluída. Tente de novo.' }) }
}

/** Chamado uma vez, antes de o jogo desenhar. */
export function iniciar() {
  if (!temLogin) { reabrir(); set({ historico: historico(), escolheu: true }); return }
  const volta = new URLSearchParams(location.hash.slice(1)), codigo = volta.get('entrada'), recusa = volta.get('entrada-erro')
  if (codigo || recusa) history.replaceState(null, '', location.pathname + location.search)
  let guardada: Sessao | null = null, anonimo = false
  try { guardada = JSON.parse(localStorage.getItem(SESSAO) ?? 'null'); anonimo = localStorage.getItem(ANONIMO) !== null } catch {}
  set({ escolheu: anonimo || !!codigo, historico: historico() })
  if (guardada?.token && guardada.jogador?.id) abrirSessao(guardada)
  reabrir()
  if (recusa && recusa !== 'OAUTH_CANCELLED') set({ erro: 'Não deu para entrar com o Google. Tente de novo.' })
  void (async () => { if (codigo) await concluirEntrada(codigo); await buscar() })()

  useGame.subscribe((s, antes) => { if (antes.started && !s.started) { if (recarregar) { location.reload(); return } publicar(); agendar(0) } })
  const ir = () => { if (!sessao || !buscou) return; save(); if (pendente()) void enviar(true) }
  addEventListener('pagehide', ir)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') ir() })
  addEventListener('online', () => { if (useConta.getState().situacao === 'offline') agendar(0) })
  // entrou ou saiu em outra aba: esta acompanha, sem cortar a partida no meio
  addEventListener('storage', e => { if (e.key !== SESSAO) return; let id = ''; try { id = JSON.parse(e.newValue ?? 'null')?.jogador?.id ?? '' } catch {}; if (id === donoAtual()) return; if (jogando()) recarregar = true; else location.reload() })
}
