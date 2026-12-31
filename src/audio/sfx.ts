import { duracaoFecho, live, useGame } from '../game/engine.ts'
import type { EventKind, GameEvents, Rarity } from '../game/types.ts'
import { cuica } from './music.ts'
import { duck, hz, noise, now, ready, tone } from './synth.ts'

const PENTA = [0, 2, 4, 7, 9]
/** Grau da pentatônica de sol, no máximo duas oitavas acima. */
const penta = (base: number, n: number) => { const k = Math.max(0, Math.min(10, n)); return hz(base + PENTA[k % 5]! + 12 * Math.floor(k / 5)) }

/** Frases melódicas esperam a vez em vez de se atropelar. */
let phraseEnd = 0
function phrase(dur: number): number {
  const t = now(), at = Math.max(t, phraseEnd)
  if (at - t > 2.5) return -1
  phraseEnd = at + dur
  if (at === t) duck(0.35, dur * 0.8, 0.3)
  return at
}

const bell = (t: number, f: number, g: number, dur = 0.7) => {
  tone({ t, f, g, dur }); tone({ t, f: f * 2, g: g * 0.35, dur: dur * 0.6 }); tone({ t, f: f * 3.01, g: g * 0.16, dur: dur * 0.3 })
}
function brass(t: number, midi: number, dur: number, g = 0.13, bend = 0) {
  const f = hz(midi)
  for (const cents of [-7, 7]) tone({
    t, dur, g, cents, type: 'sawtooth', a: 0.02, hold: dur * 0.6, f: [[0, f * 0.96], [0.04, f], [dur, f * 2 ** (bend / 12)]],
    filter: 'lowpass', cut: [[0, f * 1.5], [0.06, f * 6], [dur, f * 2]], q: 1.2, vib: dur > 0.4 ? [5.5, 16] : undefined,
  })
}
function tuba(t: number, midi: number, dur: number, g = 0.34) {
  const f = hz(midi)
  tone({ t, dur, g, a: 0.025, hold: dur * 0.55, f: [[0, f * 0.92], [0.05, f]], type: 'sawtooth', filter: 'lowpass', cut: [[0, f * 2], [0.06, f * 5], [dur, f * 2.5]] })
  tone({ t, dur, g: g * 0.7, a: 0.025, hold: dur * 0.55, f })
}

/** O TUM: corpo grave em queda, batida de madeira e tapa de papel. */
function stamp(t: number, vol = 1, pitch = 1) {
  const p = pitch * (0.98 + Math.random() * 0.04), prio = 'stamp' as const
  tone({ prio, t, dur: 0.42, g: 0.95 * vol, f: [[0, 165 * p], [0.05, 78 * p], [0.16, 50 * p], [0.42, 44 * p]] })
  tone({ prio, t, dur: 0.07, g: 0.34 * vol, type: 'triangle', f: [[0, 420 * p], [0.05, 130 * p]] })
  noise({ prio, t, dur: 0.055, g: 0.9 * vol, a: 0.001, filter: 'bandpass', cut: 820 * p, q: 5 })
  noise({ prio, t, dur: 0.03, g: 0.5 * vol, a: 0.001, filter: 'bandpass', cut: 2100 * p, q: 5 })
  noise({ prio, t: t + 0.004, dur: 0.085, g: 0.22 * vol, filter: 'highpass', cut: 3000 })
}

function stinger(r: Rarity, t: number) {
  if (r === 'raro') [79, 83, 86].forEach((m, i) => bell(t + 0.08 + i * 0.07, hz(m), 0.12, 0.5))
  else if (r === 'dourado') {
    [79, 83, 86, 88, 91, 95].forEach((m, i) => bell(t + 0.08 + i * 0.06, hz(m), 0.12, 0.8))
    for (const m of [67, 71, 74]) brass(t + 0.1, m, 0.7, 0.05)
  } else if (r === 'amaldicoado') { // tudo ao contrário: cresce devagar e some de repente
    for (const m of [55, 56, 61, 67.4]) tone({ t: t + 0.1, dur: 1.15, a: 1.08, g: 0.12, type: 'triangle', f: [[0, hz(m)], [1.1, hz(m - 1.5)]], vib: [4, 30] })
    noise({ t: t + 0.1, dur: 1.15, a: 1.08, g: 0.16, filter: 'bandpass', cut: [[0, 300], [1.1, 2600]], q: 2 })
    tone({ t: t + 1.27, dur: 0.5, g: 0.3, f: [[0, 70], [0.5, 38]] })
  }
}

export function impact(e: GameEvents['impact']) {
  if (!ready()) return
  const t = now(), q = e.quality
  if (q === 'falhou') {
    duck(0.7, 0.05)
    noise({ prio: 'stamp', t, dur: 0.018, g: 0.4, a: 0.001, filter: 'highpass', cut: 1800 })
    tone({ prio: 'stamp', t, dur: 0.03, g: 0.16, type: 'square', f: 900 })
    tone({ t: t + 0.11, dur: 0.3, g: 0.1, a: 0.03, hold: 0.12, type: 'triangle', f: [[0, 1150], [0.07, 1500], [0.3, 640]], vib: [13, 45] })
    return
  }
  duck(q === 'perfeito' ? 0.3 : 0.45, 0.1, 0.17)
  if (q === 'torto') {
    stamp(t, 0.72, 0.88)
    for (const cents of [-55, 40]) tone({ t, dur: 0.26, g: 0.15, cents, type: 'triangle', f: [[0, 330], [0.09, 190], [0.17, 250], [0.26, 140]] })
    noise({ t: t + 0.015, dur: 0.2, a: 0.03, g: 0.4, filter: 'bandpass', cut: [[0, 2000], [0.2, 380]], q: 4 })
  } else stamp(t, q === 'perfeito' ? 1 : 0.88)
  if (q === 'perfeito') {
    const k = Math.min(e.combo - 1, 10)
    bell(t + 0.012, penta(79, k), 0.2 - Math.max(0, k) * 0.008, 0.85)
    noise({ t: t + 0.01, dur: 0.22, g: 0.05, filter: 'highpass', cut: 7000 })
  }
  // despejo: cada ficha a mais faz um tlim, como uma pá virando moedas
  const fichas = Math.min(9, Math.round(Math.sqrt(Math.max(0, e.total - 1)) * 2))
  for (let i = 0; i < fichas; i++) tone({ t: t + 0.07 + i * 0.032, dur: 0.09, g: 0.055, type: 'triangle', f: penta(79, i + 1) * (0.99 + Math.random() * 0.02) })
  if (e.crit) for (const m of [55, 62, 67, 71]) brass(t + 0.03, m, 0.34, 0.085)
  stinger(e.rarity, t)
  const n = Math.min(5, e.ricochet)
  for (let i = 0; i < n; i++) {
    const at = t + 0.085 + i * 0.062 + Math.random() * 0.012, v = 0.8 - i * 0.1, p = 1 + i * 0.12
    tone({ t: at, dur: 0.1, g: 0.3 * v, f: [[0, 260 * p], [0.05, 120 * p]] })
    noise({ t: at, dur: 0.04, g: 0.45 * v, a: 0.001, filter: 'bandpass', cut: 1300 * p, q: 5 })
  }
}

let watching = false
/** Toque leve quando o verde acende. */
export function charge() {
  if (!ready() || watching) return
  watching = true
  const frame = () => {
    const s = useGame.getState()
    if (live.phase !== 'charging' || s.ended) { watching = false; return }
    if (live.charge >= 1 - s.stats.perfectWindow) { watching = false; tone({ t: now(), dur: 0.05, g: 0.09, f: 2350 }); return }
    requestAnimationFrame(frame)
  }
  frame()
}
/** Clique que só apressa o braço: estalinho. */
export function nudge() {
  if (!ready()) return
  noise({ t: now(), dur: 0.02, g: 0.1, filter: 'bandpass', cut: 1900 })
}

export function newDoc(d: GameEvents['newDoc']) {
  if (!ready()) return
  const t = now()
  noise({ t, dur: 0.24, a: 0.07, g: 0.17, filter: 'bandpass', cut: [[0, 1500], [0.14, 4200], [0.24, 2600]], q: 0.9 })
  noise({ t: t + 0.17, dur: 0.05, g: 0.08, filter: 'highpass', cut: 3500 })
  if (d.rarity === 'dourado') for (let i = 0; i < 8; i++) bell(t + 0.1 + i * 0.055, penta(91, Math.floor(Math.random() * 6)), 0.045, 0.45)
}

export function buy({ level }: GameEvents['buy']) {
  if (!ready()) return
  const t = now(), f = penta(84, level - 1); duck(0.55, 0.12)
  stamp(t, 0.5, 1.25)
  noise({ t: t + 0.05, dur: 0.05, g: 0.3, filter: 'bandpass', cut: 3200, q: 2 }) // gaveta
  noise({ t: t + 0.1, dur: 0.14, a: 0.05, g: 0.12, filter: 'bandpass', cut: [[0, 1200], [0.14, 2600]], q: 2 })
  bell(t + 0.13, f, 0.14, 0.4); bell(t + 0.2, f * 1.5, 0.16, 0.75)
}
export function denied() {
  if (!ready()) return
  const t = now()
  for (const d of [0, 0.12]) tone({ t: t + d, dur: 0.1, a: 0.006, hold: 0.06, g: 0.17, type: 'square', f: 138 - d * 160, filter: 'lowpass', cut: 900 })
}
export function ui(k: GameEvents['ui']) {
  if (!ready()) return
  const t = now()
  if (k === 'click') { tone({ t, dur: 0.05, g: 0.14, f: [[0, 760], [0.04, 520]], type: 'triangle' }); return }
  const open = k === 'open'
  noise({ t, dur: 0.18, a: 0.06, g: 0.14, filter: 'bandpass', cut: open ? [[0, 700], [0.18, 3000]] : [[0, 3000], [0.18, 700]], q: 1 })
  ;(open ? [67, 74] : [74, 67]).forEach((m, i) => tone({ t: t + 0.02 + i * 0.07, dur: 0.16, g: 0.12, f: hz(m), type: 'triangle' }))
}

const whistle = (t: number, dur: number) => {
  tone({ t, dur, a: 0.012, hold: dur * 0.8, g: 0.13, f: [[0, 2150], [0.03, 2380]], trem: 34 })
  tone({ t, dur, a: 0.012, hold: dur * 0.8, g: 0.06, f: [[0, 2500], [0.03, 2790]], trem: 34 })
}
const bark = (t: number, p: number) => {
  tone({ t, dur: 0.16, a: 0.012, hold: 0.05, g: 0.5, type: 'sawtooth', f: [[0, 330 * p], [0.04, 610 * p], [0.16, 260 * p]], filter: 'bandpass', cut: [[0, 700], [0.05, 1350], [0.16, 600]], q: 1.6 })
  noise({ t, dur: 0.1, a: 0.01, g: 0.16, filter: 'bandpass', cut: 1500, q: 1 })
}

/** Campainha de telefone de disco. */
const trim = (t: number, dur: number) => { for (const f of [1180, 1480]) tone({ t, dur, a: 0.005, hold: dur * 0.85, g: 0.09, type: 'triangle', f, trem: 22 }) }
/** O alvo do evento foi acertado: um estalo que sobe a cada acerto. */
export function eventHit({ kind, hits, need }: GameEvents['eventHit']) {
  if (!ready()) return
  const t = now(), p = 1 + 0.6 * hits / Math.max(1, need); duck(0.5)
  if (kind === 'ventania') { noise({ t, dur: 0.12, g: 0.4, a: 0.002, filter: 'highpass', cut: 2400 }); tone({ t, dur: 0.12, g: 0.22, type: 'triangle', f: 520 * p }) }
  else if (kind === 'telefone') { tone({ t, dur: 0.09, g: 0.4, f: [[0, 420], [0.09, 160]] }); if (hits < need) trim(t + 0.95, 0.4) }
  else { tone({ t, dur: 0.2, g: 0.5, f: [[0, 300 * p], [0.2, 90]] }); tone({ t: t + 0.05, dur: 0.2, g: 0.16, type: 'triangle', f: [[0, 500 * p], [0.2, 900 * p]] }) }
}
/** O último carimbo do jogo. */
export function carimboFinal() {
  if (!ready()) return
  const t = now() + 0.2; duck(0.05, 2.2, 0.6)
  tone({ t, dur: 0.9, a: 0.002, g: 0.95, f: [[0, 170], [0.12, 62], [0.9, 38]] })
  noise({ t, dur: 0.22, a: 0.001, g: 0.8, filter: 'lowpass', cut: 900 })
  noise({ t: t + 0.03, dur: 0.7, a: 0.01, g: 0.16, filter: 'bandpass', cut: 420, q: 0.8 })
}

/** 17h: a sineta, as luzes e o carimbo na folha de ponto, no compasso de Fechamento.tsx. */
export function fimDia({ dia }: GameEvents['fimDia']) {
  if (!ready()) return
  const t = now(), k = duracaoFecho(dia) / 4.5; duck(0.2, 1.2 * k)
  for (let i = 0; i < 7; i++) bell(t + i * 0.09, 1480, 0.09, 0.25)
  tone({ t: t + 0.75 * k, dur: 0.12, g: 0.22, f: [[0, 190], [0.12, 60]] }) // o disjuntor
  stamp(t + 1.3 * k + 0.12, 0.8, 1.15)
  noise({ t: t + 2.6 * k, dur: 0.16, a: 0.02, g: 0.2, filter: 'highpass', cut: 2600 }) // a folhinha
}
export function diaNovo() {
  if (!ready()) return
  const t = now(); [67, 71, 74, 79].forEach((m, i) => bell(t + i * 0.1, hz(m), 0.11, 0.5))
}

export function eventStart(k: EventKind) {
  if (!ready()) return
  const t = now()
  if (k === 'sexta') { duck(0.6, 0.5); whistle(t, 0.42); whistle(t + 0.5, 0.12); whistle(t + 0.66, 0.12); whistle(t + 0.82, 0.3) }
  else if (k === 'caramelo') { duck(0.5, 0.35); bark(t, 1); bark(t + 0.27, 1.12) }
  else if (k === 'telefone') { duck(0.4, 0.9); for (const d of [0, 0.5]) trim(t + d, 0.36) }
  else if (k === 'furafila') { duck(0.5, 0.5); whistle(t, 0.16); whistle(t + 0.24, 0.4) }
  else if (k === 'ventania') { duck(0.4, 1.2); noise({ t, dur: 1.5, a: 0.4, hold: 0.4, g: 0.3, filter: 'bandpass', cut: [[0, 300], [0.6, 1300], [1.5, 380]], q: 1.2 }) }
  else {
    duck(0.3, 1.3, 0.3)
    const beep = (d: number, dur: number, f: number, g = 0.06) => tone({ t: t + d, dur, a: 0.005, hold: dur * 0.9, g, type: 'square', f, filter: 'lowpass', cut: 3200 })
    ;[1180, 2100, 1180, 1650, 2100, 980].forEach((f, i) => beep(i * 0.075, 0.07, f))
    noise({ t: t + 0.46, dur: 0.38, a: 0.02, hold: 0.3, g: 0.13, filter: 'bandpass', cut: [[0, 1100], [0.18, 2400], [0.38, 1500]], q: 2.5, trem: 27 })
    beep(0.46, 0.36, 1800, 0.03)
    beep(0.95, 0.16, 392, 0.13); beep(1.13, 0.34, 277, 0.13) // erro
  }
}
export function systemHit({ hits, need }: GameEvents['systemHit']) {
  if (!ready()) return
  const t = now(), p = 1 + 0.5 * Math.min(1, hits / Math.max(1, need)); duck(0.5)
  tone({ t, dur: 0.16, g: 0.55, f: [[0, 260 * p], [0.08, 95 * p]] })
  noise({ t, dur: 0.07, g: 0.6, a: 0.001, filter: 'bandpass', cut: 620 * p, q: 2.5 })
  tone({ t, dur: 0.2, g: 0.07, type: 'square', f: 1130 * p, filter: 'bandpass', cut: 1700, q: 3 }) // carcaça vibrando
}
export function eventEnd({ kind, won }: GameEvents['eventEnd']) {
  if (!ready()) return
  const t = phrase(won ? 0.6 : 0.7); if (t < 0) return
  if (!won) { [67, 63, 58].forEach((m, i) => tone({ t: t + i * 0.17, dur: 0.26, g: 0.2, type: 'triangle', f: [[0, hz(m)], [0.25, hz(m - 0.6)]] })); return }
  if (kind === 'sexta') { whistle(t, 0.14); whistle(t + 0.2, 0.36) }
  if (kind === 'caramelo') bark(t, 1.2)
  ;[74, 79, 83, 86].forEach((m, i) => bell(t + 0.05 + i * 0.08, hz(m), 0.14, 0.5))
}

export function bossStart() {
  if (!ready()) return
  const t = phrase(2.3); if (t < 0) return
  const line: [number, number, number][] = [[0, 43, 0.16], [0.22, 38, 0.16], [0.44, 43, 0.16], [0.66, 44, 0.12], [0.8, 43, 0.12], [0.94, 41, 0.16], [1.16, 38, 0.2], [1.5, 31, 0.75]]
  for (const [d, m, dur] of line) tuba(t + d, m, dur)
  noise({ t: t + 1.5, dur: 0.7, g: 0.12, filter: 'highpass', cut: 5000 })
}
export function bossHit({ damage }: GameEvents['bossHit']) {
  if (!ready()) return
  const t = now() + 0.05, g = Math.min(0.34, 0.16 + damage * 0.025)
  tone({ t, dur: 0.22, g, type: 'triangle', f: [[0, 210], [0.05, 340], [0.22, 120]], vib: [28, 120] })
  tuba(t + 0.03, 34 + Math.random() * 3, 0.16, g * 0.7)
}
export function bossEnd({ won }: GameEvents['bossEnd']) {
  if (!ready()) return
  const t = phrase(won ? 1.7 : 2.3); if (t < 0) return
  if (won) {
    ;([[0, 62, 0.12], [0.14, 67, 0.12], [0.28, 71, 0.12], [0.42, 74, 0.28], [0.74, 71, 0.12]] as const).forEach(([d, m, dur]) => brass(t + d, m, dur))
    for (const m of [55, 67, 71, 74, 79]) brass(t + 0.9, m, 0.85, 0.075)
    noise({ t: t + 0.9, dur: 0.9, g: 0.14, filter: 'highpass', cut: 5500 })
  } else {
    [62, 61, 60].forEach((m, i) => brass(t + i * 0.36, m, 0.32, 0.12, -0.4))
    brass(t + 1.08, 59, 1.1, 0.13, -2)
  }
}
export function milestone() {
  if (!ready()) return
  const t = phrase(1.1); if (t < 0) return
  ;([[0, 67], [0.12, 71], [0.24, 74]] as const).forEach(([d, m]) => brass(t + d, m, 0.11, 0.11))
  for (const m of [62, 67, 71, 79]) brass(t + 0.38, m, 0.6, 0.07)
  bell(t + 0.38, hz(91), 0.1, 0.9)
}
/** A música para no pump() ao ver `ended`. Aqui: silêncio, um carimbo e a risada da cuíca. */
export function demoEnd() {
  if (!ready()) return
  const t = Math.max(now() + 1.5, phraseEnd + 0.9); phraseEnd = t + 2
  stamp(t)
  for (let i = 0; i < 5; i++) { const f = 640 - i * 48; cuica(t + 0.85 + i * 0.15, f * 0.75, f * 1.25, 0.11, 0.3) }
  cuica(t + 1.62, 760, 300, 0.4, 0.32)
}

/** Som de cada poder; curto, para aguentar repetição. */
export function poder(p: GameEvents['poder']) {
  if (!ready()) return
  const t = now()
  if (p.id === 'raio') {
    noise({ t, dur: 0.09, g: 0.3, filter: 'highpass', cut: 2600 }); noise({ t: t + 0.05, dur: 0.6, g: 0.24, filter: 'lowpass', cut: [[0, 900], [0.6, 120]] })
    tone({ t, dur: 0.16, g: 0.12, type: 'sawtooth', f: [[0, 1900], [0.16, 90]] })
  } else if (p.id === 'gigante' || p.id === 'decreto') {
    if (p.id === 'decreto') for (const m of [55, 62, 67, 74]) brass(t + 0.2, m, 0.9, 0.1)
    tone({ t, dur: 0.2, g: 0.14, f: [[0, 1300], [0.2, 260]] }); stamp(t + 0.2, 1, 0.55); noise({ t: t + 0.2, dur: 0.5, g: 0.22, filter: 'lowpass', cut: [[0, 500], [0.5, 80]] })
  } else if (p.id === 'chuva') for (let i = 0; i < 7; i++) tone({ t: t + i * 0.05, dur: 0.14, g: 0.09, type: 'triangle', f: penta(67, 9 - i) })
  else if (p.id === 'aviao') noise({ t, dur: 0.4, a: 0.12, g: 0.13, filter: 'bandpass', cut: [[0, 900], [0.2, 3200], [0.4, 1300]], q: 2 })
  else if (p.id === 'caixa') { // apito e correria
    tone({ t, dur: 0.28, g: 0.12, hold: 0.2, f: 2300, trem: 26 }); for (let i = 0; i < 9; i++) noise({ t: t + 0.2 + i * 0.075, dur: 0.05, g: 0.14, filter: 'lowpass', cut: 420 + (i % 3) * 120 })
  } else if (p.id === 'pamonha') { // alto-falante rouco e motorzinho
    ;[7, 7, 9, 7, 4, 7].forEach((n, i) => tone({ t: t + i * 0.16, dur: 0.17, g: 0.11, type: 'square', f: hz(67 + n), filter: 'bandpass', cut: 1500, q: 2.5 }))
    tone({ t, dur: 1.3, g: 0.13, a: 0.2, hold: 0.7, type: 'sawtooth', f: [[0, 58], [0.7, 74], [1.3, 50]], filter: 'lowpass', cut: 260, trem: 17 })
  } else if (p.id === 'ovni') tone({ t, dur: 1.5, g: 0.13, a: 0.15, hold: 0.9, f: [[0, 420], [0.5, 900], [1.5, 1500]], vib: [8, 90] })
  else if (p.id === 'digital') for (let i = 0; i < 4; i++) tone({ t: t + i * 0.09, dur: 0.12, g: 0.1, type: 'square', f: hz([84, 79, 84, 91][i]!), filter: 'lowpass', cut: 3200 })
  else if (p.id === 'feriado') { noise({ t, dur: 1.5, a: 0.5, g: 0.2, filter: 'lowpass', cut: [[0, 300], [0.6, 1500], [1.5, 250]] }); [0, 4, 7, 12].forEach((n, i) => bell(t + i * 0.1, hz(72 + n), 0.08, 0.6)) }
  else if (p.id === 'buraco') { tone({ t, dur: 1.8, a: 0.2, g: 0.3, f: [[0, 160], [1.2, 40], [1.8, 28]], vib: [5, 12] }); noise({ t, dur: 1.7, a: 0.8, g: 0.2, filter: 'bandpass', cut: [[0, 300], [1.6, 2200]], q: 3 }) }
  else for (const d of [0, 0.15]) tone({ t: t + d, dur: 0.1, g: 0.2, type: 'sawtooth', f: [[0, 420], [0.03, 640], [0.1, 260]], filter: 'bandpass', cut: 1100, q: 1.5 })
}

/** Prêmio de marco: arpejo e cascata de moedas. */
export function premio() {
  if (!ready()) return
  const t = now()
  for (let i = 0; i < 14; i++) bell(t + 0.15 + i * 0.045, penta(74, i % 10), 0.07, 0.35)
}

/** Splash da almofada ou tapa do maço na mesa. */
export function encosta(tipo: GameEvents['encosta']) {
  if (!ready()) return
  const t = now()
  if (tipo === 'tinta') for (const d of [0, 0.11]) {
    noise({ t: t + d, dur: 0.13, g: 0.26, filter: 'lowpass', cut: [[0, 1400], [0.13, 260]] }); tone({ t: t + d, dur: 0.12, g: 0.2, f: [[0, 210], [0.05, 480], [0.12, 300]] })
  } else {
    noise({ t, dur: 0.07, g: 0.5, filter: 'lowpass', cut: 1600 }); tone({ t, dur: 0.2, g: 0.45, f: [[0, 150], [0.2, 55]] })
    for (let i = 0; i < 7; i++) noise({ t: t + 0.06 + i * 0.022, dur: 0.02, g: 0.09, filter: 'highpass', cut: 2600 + i * 250 }) // folheado
  }
}
export function recarregou(r: GameEvents['recarregou']) {
  if (!ready() || (r.auto && !r.premio)) return
  const t = now(); for (let i = 0; i < 3; i++) tone({ t: t + i * 0.05, dur: 0.16, g: 0.1, type: 'triangle', f: penta(74, i * 2 + (r.premio ? 3 : 0)) })
}

/** Prólogo: sineta alegre a cada chegada, burburinho que cresce e a pancada final. */
export function abertura(n: number) {
  if (!ready()) return
  const t = now()
  if (n === 0) [0, 4, 7, 12].forEach((m, i) => bell(t + i * 0.13, hz(72 + m), 0.09, 0.7))
  else if (n === 2 || n === 3) for (const d of [0, 0.16]) bell(t + d, hz(n === 2 ? 88 : 90), 0.12, 0.6)
  else if (n === 4) { for (let i = 0; i < 6; i++) bell(t + i * 0.2, hz(88 + (i % 3)), 0.09, 0.35); noise({ t, dur: 5.6, a: 4.6, g: 0.26, filter: 'bandpass', cut: [[0, 260], [5.4, 900]], q: 0.8 }) }
  else if (n === 5) for (let i = 0; i < 26; i++) noise({ t: t + i * 0.12, dur: 0.06, g: 0.08 + i * 0.004, filter: 'lowpass', cut: 260 + (i % 4) * 90 }) // correria
  else if (n === 6) { stamp(t, 1, 0.6); for (const m of [50, 57, 62, 65]) brass(t + 0.05, m, 1.1, 0.1) }
}
