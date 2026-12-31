import { Color } from 'three'
import { ABRE, duracaoFecho, live, useGame } from '../game/engine.ts'
import { fx } from './fx.tsx'

/** Uma hora do dia: sol, céu, feixe da janela, lâmpadas, luz ambiente e névoa. As 15h são a luz original do jogo. */
interface Hora { h: number; sol: string; forca: number; ceu: string; janela: string; feixe: number; lampada: number; ambiente: number; nevoa: string }
const HORAS: Hora[] = [
  { h: 8, sol: '#ffe6c0', forca: 2.1, ceu: '#d3e6ee', janela: '#eef3ea', feixe: 0.22, lampada: 0.6, ambiente: 0.95, nevoa: '#e9e0c4' },
  { h: 12, sol: '#fff0d6', forca: 2.6, ceu: '#cfe9f5', janela: '#fff8e4', feixe: 0.15, lampada: 0.6, ambiente: 1, nevoa: '#f2e3bd' },
  { h: 15, sol: '#ffd596', forca: 2.5, ceu: '#ffdf9f', janela: '#ffe8b4', feixe: 0.34, lampada: 0.75, ambiente: 0.95, nevoa: '#f2d9a6' },
  { h: 16.5, sol: '#ff9d5c', forca: 2, ceu: '#ffa566', janela: '#ffb56e', feixe: 0.45, lampada: 0.95, ambiente: 0.85, nevoa: '#e8b98a' },
  { h: 17, sol: '#c98a8f', forca: 1.2, ceu: '#a578a8', janela: '#c58a9c', feixe: 0.08, lampada: 1, ambiente: 0.78, nevoa: '#c39a98' },
]
const NOITE: Hora = { h: 24, sol: '#5a6fa8', forca: 0.35, ceu: '#27305c', janela: '#2c3766', feixe: 0, lampada: 0.12, ambiente: 0.34, nevoa: '#4a4a63' }
const CORES = ['sol', 'ceu', 'janela', 'nevoa'] as const, FORCAS = ['forca', 'feixe', 'lampada', 'ambiente'] as const
const tinta = (x: Hora) => ({ sol: new Color(x.sol), ceu: new Color(x.ceu), janela: new Color(x.janela), nevoa: new Color(x.nevoa) })
const PRONTAS = HORAS.map(tinta), ESCURO = tinta(NOITE)

/** A luz de agora. Mutável: a sala e as luzes leem no próprio quadro. */
export const luz = { sol: new Color(), ceu: new Color(), janela: new Color(), nevoa: new Color(), forca: 2.5, feixe: 0.34, lampada: 1, ambiente: 0.95, hora: ABRE, noite: 0 }
const suave = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }
let espera = 0, pintada = -1
export function atualizarLuz(dt: number) {
  const s = useGame.getState(), p = s.fechando ? live.fecho / duracaoFecho(s.dia) : 0
  // na tela inicial e no prólogo vale a tarde de sempre
  const hora = !s.started || s.abertura ? 15 : s.ended && s.final === 'expediente' ? 17 : s.fechando ? (p < 0.7 ? 17 : ABRE) : s.hora
  const alvo = s.fechando ? suave(p / 0.18) * (1 - suave((p - 0.72) / 0.28)) * (fx.reduced ? 0.6 : 1) : 0
  luz.noite += (alvo - luz.noite) * Math.min(1, dt * 12); if (luz.noite < 0.002) luz.noite = 0
  luz.hora = hora
  // de dia a luz anda devagar: quatro vezes por segundo sobra
  if ((espera -= dt) > 0 && !s.fechando && luz.noite === 0 && Math.abs(hora - pintada) < 0.2) return
  espera = 0.25; pintada = hora
  const i = Math.max(1, HORAS.findIndex(x => x.h >= hora)), a = HORAS[i - 1]!, b = HORAS[i]!, k = Math.max(0, (hora - a.h) / (b.h - a.h)), n = luz.noite
  for (const c of CORES) luz[c].copy(PRONTAS[i - 1]![c]).lerp(PRONTAS[i]![c], k).lerp(ESCURO[c], n)
  for (const f of FORCAS) { const v = a[f] + (b[f] - a[f]) * k; luz[f] = v + (NOITE[f] - v) * n }
}
