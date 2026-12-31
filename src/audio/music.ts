import { useGame } from '../game/engine.ts'
import { glide, hz, noise, pluck, ready, tone, type Rig } from './synth.ts'

/** Samba original em sol maior: 8 compassos de 16 semicolcheias, camadas conforme o combo. */
const LOOKAHEAD = 0.12
// médio-curto-médio-longo: a 3ª e a 4ª semicolcheias chegam um tiquinho antes
const SWING = [0, 0.012, -0.018, -0.022]
const LAYERS = { pandeiro: [0, -0.2], surdo: [2, 0], tamborim: [4, 0.35], cavaco: [6, -0.3], topo: [9, 0.2] } as const
type Layer = keyof typeof LAYERS
const NAMES = Object.keys(LAYERS) as Layer[]

const G6 = [62, 67, 71, 76], E7 = [62, 68, 71, 76], Am7 = [64, 67, 69, 72], D79 = [66, 69, 72, 76], Bm7b5 = [65, 69, 71, 74], Cm6 = [63, 67, 69, 72]
const CHORDS = [[G6, G6], [E7, E7], [Am7, D79], [G6, G6], [Bm7b5, E7], [Am7, Am7], [Cm6, D79], [G6, D79]]
const TAMBORIM = 'x.x.xx.x.x.xx.x.' // teleco-teco
const CAVACO = 'X..x.xX..x.X.xx.'
const AGOGO = 'H.HL.L.HH.L.L.H.'
const MELODY: [step: number, midi: number, len: number][][] = [
  [[2, 74, 2], [4, 76, 1], [5, 79, 3], [10, 78, 1], [11, 76, 3]],
  [[0, 74, 3], [5, 71, 1], [6, 74, 2], [9, 76, 3], [14, 80, 2]],
  [[0, 81, 3], [5, 79, 1], [6, 76, 2], [9, 78, 2], [11, 76, 1], [12, 74, 3]],
  [[0, 71, 4], [10, 67, 1], [11, 69, 1], [12, 71, 1], [13, 74, 3]],
  [[0, 77, 3], [5, 74, 1], [6, 77, 2], [8, 76, 3], [13, 80, 3]],
  [[0, 81, 2], [3, 84, 3], [8, 83, 1], [9, 81, 2], [12, 76, 3]],
  [[0, 75, 3], [5, 79, 1], [6, 81, 2], [9, 78, 2], [11, 81, 1], [12, 84, 2], [14, 81, 2]],
  [[0, 79, 5], [12, 74, 1], [13, 76, 1], [14, 78, 2]],
]

let layers: Record<Layer, GainNode> | null = null
const audible: Record<Layer, boolean> = { pandeiro: false, surdo: false, tamborim: false, cavaco: false, topo: false }
const fadeEnd: Record<Layer, number> = { pandeiro: 0, surdo: 0, tamborim: 0, cavaco: 0, topo: 0 }
/** No lobby toca o mesmo samba, manso: cavaquinho, pandeiro e melodia. */
type Modo = 'hub' | 'jogo' | null
const HUB: readonly Layer[] = ['pandeiro', 'cavaco', 'topo'], HUB_BPM = 86
let modo: Modo = null, step = 0, bar = 0, next = 0, bpm = 100, muted: boolean | null = null

function setup(r: Rig) {
  layers = {} as Record<Layer, GainNode>
  for (const n of NAMES) {
    const g = r.ctx.createGain(), p = r.ctx.createStereoPanner(); g.gain.value = 0; p.pan.value = LAYERS[n][1]
    g.connect(p).connect(r.duck); layers[n] = g
  }
}

/** Chamado a cada ~25 ms. Também cuida do mudo, para que tudo siga o estado do jogo num lugar só. */
export function pump() {
  const r = ready(); if (!r) return
  const s = useGame.getState(), t = r.ctx.currentTime
  if (s.muted !== muted) { glide(r.master.gain, s.muted ? 0 : 1, 0.03); muted = s.muted }
  if (!layers) setup(r)
  const want: Modo = !s.started ? 'hub' : s.ended || s.abertura || s.fechando ? null : 'jogo'
  if (want !== modo) {
    modo = want; glide(r.music.gain, want === 'jogo' ? 0.75 : want ? 0.6 : 0, want ? 0.25 : 0.04)
    if (want) { step = bar = 0; next = t + 0.08; bpm = want === 'hub' ? HUB_BPM : 100 }
  }
  if (!modo || r.ctx.state !== 'running') return
  const party = s.event?.kind === 'sexta', combo = party ? 99 : s.combo
  for (const n of NAMES) {
    const on = modo === 'hub' ? HUB.includes(n) : combo >= LAYERS[n][0]; if (on === audible[n]) continue
    audible[n] = on
    const barLen = 240 / bpm
    glide(layers![n].gain, on ? 1 : 0, on ? 0.2 : barLen / 4) // ao perder o combo, some ao longo de um compasso
    fadeEnd[n] = on ? Infinity : t + barLen * 1.5
  }
  const target = modo === 'hub' ? HUB_BPM : party ? 132 : 100 + Math.min(s.combo, 12) / 12 * 16
  while (next < t - 0.03) advance(target) // a aba engasgou: pula em vez de despejar notas atrasadas
  while (next < t + LOOKAHEAD) { schedule(next + SWING[step % 4]! * 60 / bpm); advance(target) }
}
function advance(target: number) {
  bpm += (target - bpm) * 0.06; next += 15 / bpm
  if (++step === 16) { step = 0; bar = (bar + 1) % 16 }
}

function schedule(t: number) {
  const L = layers!, live = (n: Layer) => fadeEnd[n] > t, i = step, b = bar % 8, hum = () => 0.88 + Math.random() * 0.24
  const M = { prio: 'music' as const }
  if (live('pandeiro')) {
    const to = L.pandeiro, k = i % 4, acc = [0.8, 0.45, 0.7, 0.6][k]! * hum()
    noise({ ...M, to, t, dur: k === 2 ? 0.09 : 0.05, g: 0.13 * acc, filter: 'bandpass', cut: 8200, q: 1.4 })
    tone({ ...M, to, t, dur: 0.045, g: 0.018 * acc, f: 6350, type: 'triangle' })
    if (k === 0) { const open = i % 8 === 4; tone({ ...M, to, t, dur: open ? 0.2 : 0.09, g: open ? 0.3 : 0.2, f: [[0, 185], [0.05, open ? 118 : 135]] }) }
    if (i === 6 || i === 14 || i === 11) noise({ ...M, to, t, dur: 0.06, g: 0.22 * hum(), filter: 'bandpass', cut: 1500, q: 1.1 })
  }
  if (live('surdo')) {
    const to = L.surdo
    if (i % 8 === 4) { // o tempo 2 é do surdo de primeira
      tone({ ...M, to, t, dur: 0.55, g: 0.62, a: 0.004, f: [[0, 92], [0.07, 59], [0.5, 56]] })
      noise({ ...M, to, t, dur: 0.05, g: 0.16, filter: 'lowpass', cut: 420 })
    } else if (i % 8 === 0) tone({ ...M, to, t, dur: 0.22, g: 0.28, a: 0.004, f: [[0, 112], [0.06, 80]] })
    else if ((i === 15 && bar % 2) || (i === 7 && b === 7)) tone({ ...M, to, t, dur: 0.16, g: 0.24, a: 0.004, f: [[0, 118], [0.06, 84]] })
  }
  if (live('tamborim')) {
    const hit = TAMBORIM[i] === 'x', g = (hit ? 0.2 : 0.03) * hum(), to = L.tamborim
    tone({ ...M, to, t, dur: 0.055, g, type: 'triangle', f: [[0, 980], [0.03, 780]] })
    if (hit) noise({ ...M, to, t, dur: 0.035, g: 0.16, filter: 'bandpass', cut: 2900, q: 1.5 })
  }
  if (live('cavaco') && CAVACO[i] !== '.') {
    const strong = CAVACO[i] === 'X', notes = CHORDS[b]![i < 8 ? 0 : 1]!, up = i % 2 === 1
    notes.forEach((_, n) => pluck(notes[up ? 3 - n : n]!, { ...M, to: L.cavaco, t: t + n * 0.007, dur: strong ? 0.42 : 0.15, g: (strong ? 0.15 : 0.1) * hum() }))
  }
  if (live('topo')) {
    const to = L.topo, a = AGOGO[i]
    if (a !== '.' && modo !== 'hub') { const f = a === 'H' ? 1175 : 880; for (const [m, g] of [[1, 0.055], [2.71, 0.018]] as const) tone({ ...M, to, t, dur: 0.16, g, f: f * m, type: 'triangle' }) }
    const sung = bar < 8 // a melodia canta uma volta e descansa outra, quando a cuíca responde
    if (sung) for (const [st, midi, len] of MELODY[b]!) if (st === i) {
      const dur = len * 15 / bpm * 0.95 + 0.05, f = hz(midi)
      tone({ ...M, to, t, dur, a: 0.018, hold: dur * 0.6, g: 0.12, type: 'triangle', f: [[0, f * 0.97], [0.03, f]], vib: [5.5, 14] })
      noise({ ...M, to, t, dur: 0.06, a: 0.01, g: 0.02, filter: 'bandpass', cut: f * 2, q: 3 })
    }
    if (b % 4 === 3 || (!sung && b % 2 === 1)) {
      if (i === 6 || i === 8) cuica(t, 520, 760, 0.11, 0.1, to)
      if (i === 11) cuica(t, 820, 430, 0.24, 0.12, to)
    }
  }
}

export function cuica(t: number, from: number, to: number, dur: number, g: number, dest?: AudioNode) {
  tone({ t, dur, g, a: 0.015, hold: dur * 0.5, type: 'sawtooth', f: [[0, from], [dur * 0.8, to]], filter: 'bandpass', cut: [[0, from * 1.6], [dur * 0.8, to * 1.6]], q: 3, vib: [23, 18], to: dest, prio: dest ? 'music' : undefined })
}
