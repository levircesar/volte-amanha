/** Contexto, barramentos e geradores básicos. Toda voz sobe e desce em rampa e se desconecta no fim. */
export type Path = [dt: number, value: number][]

export interface Rig {
  ctx: AudioContext; sfx: GainNode; music: GainNode; duck: GainNode; master: GainNode; noise: AudioBuffer
}
let rig: Rig | null = null
let resumeTry = -1e9
let voices = 0
const MUSIC_CAP = 44, SFX_CAP = 76, STAMP_CAP = 96

const hidden = () => typeof document !== 'undefined' && document.hidden

function build(ctx: AudioContext, muted: boolean): Rig {
  const gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
  const master = gain(muted ? 0 : 1, ctx.destination)
  // tanh suave no fim: nenhum pico passa de 0 dBFS
  const clip = ctx.createWaveShaper(), curve = new Float32Array(1025)
  for (let i = 0; i < curve.length; i++) { const x = i / 512 - 1, a = Math.abs(x); curve[i] = a < 0.7 ? x : Math.sign(x) * (0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)) }
  clip.curve = curve; clip.connect(master)
  const trim = gain(0.7, clip) // compensa o ganho automático dos compressores
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.08
  limiter.connect(trim)
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.16
  comp.connect(limiter)

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = noise.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  // salinha de repartição: impulso curto e abafado
  const len = Math.floor(ctx.sampleRate * 0.55), ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let lp = 0
    for (let i = 0; i < len; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.35; d[i] = lp * (1 - i / len) ** 3 }
  }
  const room = ctx.createConvolver(); room.buffer = ir; room.connect(comp)

  const sfx = gain(0.9, comp); sfx.connect(gain(0.16, room))
  const music = gain(0, comp); music.connect(gain(0.12, room))
  return { ctx, sfx, music, duck: gain(1, music), master, noise }
}

/** Chamar dentro de um gesto. Cria o contexto na primeira vez e o retoma nas outras. */
export function unlock(muted: boolean): void {
  if (typeof window === 'undefined' || hidden()) return
  if (!rig) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    try { rig = build(new AC({ latencyHint: 'interactive' }), muted) } catch { return }
  }
  wake()
}
export function wake(): void {
  if (!rig || rig.ctx.state === 'running' || rig.ctx.state === 'closed') return
  resumeTry = performance.now(); rig.ctx.resume().catch(() => {})
}
export function sleep(): void { if (rig?.ctx.state === 'running') rig.ctx.suspend().catch(() => {}) }

/** O rig, só quando o som sairia agora (evita acumular efeitos num contexto suspenso). */
export function ready(): Rig | null {
  if (!rig || hidden()) return null
  return rig.ctx.state === 'running' || performance.now() - resumeTry < 400 ? rig : null
}
export const now = () => rig?.ctx.currentTime ?? 0
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** Automação sem salto: parte sempre do valor corrente. */
export function glide(p: AudioParam, v: number, tau: number, at = now()) { p.cancelScheduledValues(at); p.setTargetAtTime(v, at, tau) }

export function duck(depth = 0.45, hold = 0.09, tau = 0.16) {
  if (!rig) return
  const p = rig.duck.gain, t = rig.ctx.currentTime
  glide(p, depth, 0.012, t); p.setTargetAtTime(1, t + hold, tau)
}

function follow(p: AudioParam, v: number | Path, t: number) {
  if (typeof v === 'number') { p.setValueAtTime(v, t); return }
  p.setValueAtTime(v[0]![1], t + v[0]![0])
  for (let i = 1; i < v.length; i++) p.exponentialRampToValueAtTime(v[i]![1], t + v[i]![0])
}

export interface Voice {
  t: number; dur: number; g: number
  a?: number                 // ataque (s)
  hold?: number              // sustentação após o ataque (s)
  to?: AudioNode             // padrão: sfx
  filter?: BiquadFilterType; cut?: number | Path; q?: number
  trem?: number              // Hz de trêmulo (apito)
  prio?: 'music' | 'stamp'
}
function play(src: AudioScheduledSourceNode, v: Voice, r: Rig, extra: AudioNode[] = [], offset?: number) {
  const { ctx } = r, t = Math.max(v.t, ctx.currentTime), nodes: AudioNode[] = [src, ...extra]
  let out: AudioNode = src
  if (v.filter) {
    const f = ctx.createBiquadFilter(); f.type = v.filter; f.Q.value = v.q ?? 0.8; follow(f.frequency, v.cut ?? 1000, t)
    out.connect(f); out = f; nodes.push(f)
  }
  const end = t + v.dur + 0.015
  if (v.trem) {
    const m = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain()
    m.gain.value = 0.6; depth.gain.value = 0.4; lfo.frequency.value = v.trem
    lfo.connect(depth).connect(m.gain); lfo.start(t); lfo.stop(end)
    out.connect(m); out = m; nodes.push(m, lfo, depth)
  }
  const e = ctx.createGain(), a = Math.min(v.a ?? 0.002, v.dur * 0.95)
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v.g, t + a)
  if (v.hold) e.gain.setValueAtTime(v.g, t + Math.min(a + v.hold, v.dur * 0.95))
  e.gain.exponentialRampToValueAtTime(v.g * 0.001, t + v.dur); e.gain.linearRampToValueAtTime(0, t + v.dur + 0.01)
  out.connect(e).connect(v.to ?? r.sfx); nodes.push(e)
  voices++
  src.onended = () => { voices--; for (const n of nodes) n.disconnect() }
  if (offset === undefined) src.start(t); else (src as AudioBufferSourceNode).start(t, offset)
  src.stop(end)
}
const full = (v: Voice) => voices >= (v.prio === 'music' ? MUSIC_CAP : v.prio === 'stamp' ? STAMP_CAP : SFX_CAP)

export interface Tone extends Voice { f: number | Path; type?: OscillatorType; cents?: number; vib?: [rate: number, cents: number] }
export function tone(v: Tone) {
  const r = rig; if (!r || full(v)) return
  const o = r.ctx.createOscillator(), t = Math.max(v.t, r.ctx.currentTime), extra: AudioNode[] = []
  o.type = v.type ?? 'sine'; o.detune.value = v.cents ?? 0; follow(o.frequency, v.f, t)
  if (v.vib) {
    const l = r.ctx.createOscillator(), d = r.ctx.createGain()
    l.frequency.value = v.vib[0]; d.gain.value = v.vib[1]; l.connect(d).connect(o.detune); l.start(t); l.stop(t + v.dur + 0.015); extra.push(l, d)
  }
  play(o, v, r, extra)
}
export function noise(v: Voice) {
  const r = rig; if (!r || full(v)) return
  const s = r.ctx.createBufferSource(); s.buffer = r.noise; s.loop = true
  play(s, v, r, [], Math.random() * 1.9)
}

const plucks = new Map<number, AudioBuffer>()
/** Corda de cavaquinho por Karplus-Strong, gerada uma vez por nota. */
export function pluck(midi: number, v: Voice) {
  const r = rig; if (!r || full(v)) return
  let b = plucks.get(midi)
  if (!b) {
    const sr = r.ctx.sampleRate, period = sr / hz(midi), n = Math.floor(period - 0.5), frac = period - 0.5 - n
    b = r.ctx.createBuffer(1, Math.floor(sr * 0.9), sr)
    const d = b.getChannelData(0), c = (1 - frac) / (1 + frac) // passa-tudo para afinar a fração de amostra
    let prev = 0
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; prev += (w - prev) * 0.7; d[i] = prev }
    let xi = 0, yo = 0, peak = 0.01
    for (let i = n; i < d.length; i++) {
      const x = 0.4975 * (d[i - n]! + (i > n ? d[i - n - 1]! : 0)), y = c * x + xi - c * yo
      xi = x; yo = y; d[i] = y
    }
    let mean = 0; for (const x of d) mean += x; mean /= d.length
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]! - mean))
    for (let i = 0; i < d.length; i++) d[i] = (d[i]! - mean) / peak
    plucks.set(midi, b)
  }
  const s = r.ctx.createBufferSource(); s.buffer = b; play(s, v, r)
}
