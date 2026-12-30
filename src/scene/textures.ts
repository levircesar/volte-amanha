import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Doc, Quality } from '../game/types.ts'

export type Ctx = CanvasRenderingContext2D
export interface Tex { tex: THREE.CanvasTexture; paint: (draw: (c: Ctx, w: number, h: number) => void) => void }
const SANS = '"Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif'
const MONO = '"Courier New", Courier, monospace'

export function makeTex(w: number, h: number): Tex {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const c = cv.getContext('2d')!
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  return { tex, paint(draw) { c.save(); c.clearRect(0, 0, w, h); draw(c, w, h); c.restore(); tex.needsUpdate = true } }
}
/** Textura pintada na montagem e descartada ao desmontar. */
export function useTex(w: number, h: number, draw?: (c: Ctx, w: number, h: number) => void): Tex {
  const t = useMemo(() => { const x = makeTex(w, h); if (draw) x.paint(draw); return x }, [w, h, draw])
  useEffect(() => () => t.tex.dispose(), [t])
  return t
}

function lines(c: Ctx, text: string, max: number): string[] {
  const out: string[] = []; let line = ''
  for (const w of text.split(/\s+/)) {
    const next = line ? line + ' ' + w : w
    if (line && c.measureText(next).width > max) { out.push(line); line = w } else line = next
  }
  if (line) out.push(line)
  return out
}
function wrap(c: Ctx, text: string, x: number, y: number, max: number, lh: number, maxLines = 99): number {
  const all = lines(c, text, max), n = Math.min(all.length, maxLines)
  for (let i = 0; i < n; i++, y += lh) c.fillText(i === n - 1 && all.length > n ? all[i] + '…' : all[i]!, x, y, max)
  return y
}
function speckle(c: Ctx, w: number, h: number, n: number, color: string) {
  c.fillStyle = color
  for (let i = 0; i < n; i++) c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2)
}

const LOOK = {
  comum: { bg: '#fbf6e8', ink: '#2b2118', head: '#3e6b58', line: '#b9ab8c' },
  urgente: { bg: '#fdf1e4', ink: '#2b2118', head: '#d8322a', line: '#d9a293' },
  raro: { bg: '#eef4ff', ink: '#16264d', head: '#24469c', line: '#9db1dd' },
  dourado: { bg: '#ffd75e', ink: '#5a3200', head: '#8a5200', line: '#b57b14' },
  amaldicoado: { bg: '#2a1440', ink: '#e9c9ff', head: '#c77dff', line: '#7b45a8' },
} as const

/** Pensado para 640 x 870. */
export function drawDoc(c: Ctx, w: number, h: number, d: Doc) {
  const L = LOOK[d.rarity], m = 44, iw = w - m * 2
  c.fillStyle = L.bg; c.fillRect(0, 0, w, h)
  if (d.rarity === 'dourado') {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#ffe68a'); g.addColorStop(0.35, '#ffc93c'); g.addColorStop(0.5, '#fff3b8'); g.addColorStop(0.65, '#ffc93c'); g.addColorStop(1, '#eda51c')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
  }
  speckle(c, w, h, 260, d.rarity === 'amaldicoado' ? 'rgba(200,120,255,.12)' : 'rgba(90,60,20,.07)')
  c.strokeStyle = L.line; c.lineWidth = d.rarity === 'dourado' ? 8 : 3; c.strokeRect(18, 18, w - 36, h - 36)
  if (d.rarity === 'dourado') { c.lineWidth = 2; c.strokeRect(30, 30, w - 60, h - 60) }
  c.textBaseline = 'alphabetic'
  let y = 72
  if (d.rarity === 'urgente') {
    c.fillStyle = '#d8322a'; c.fillRect(0, 26, w, 58)
    c.fillStyle = '#fff'; c.font = `900 36px ${SANS}`; c.textAlign = 'center'; c.fillText('URGENTE  •  PRA ONTEM', w / 2, 68); y = 120
  }
  c.textAlign = 'left'
  c.fillStyle = L.head; c.font = `700 21px ${SANS}`; c.fillText('REPARTIÇÃO GERAL DE TUDO', m, y)
  c.font = `700 21px ${MONO}`; c.textAlign = 'right'; c.fillText('Nº ' + d.protocol, w - m, y); c.textAlign = 'left'
  c.fillRect(m, y + 14, iw, 4)
  let size = 54
  do { c.font = `900 ${size}px ${SANS}`; if (lines(c, d.title, iw).length <= 3) break } while ((size -= 4) > 28)
  c.fillStyle = L.ink
  y = wrap(c, d.title, m, y + 30 + size, iw, size * 1.08, 3)
  const room = 570 - y; size = 32
  do { c.font = `500 ${size}px ${SANS}`; if (lines(c, d.body, iw).length * size * 1.3 <= room) break } while ((size -= 2) > 18)
  wrap(c, d.body, m, y + 14, iw, size * 1.3, Math.max(1, Math.floor(room / (size * 1.3))))
  // área do carimbo + requerente
  c.strokeStyle = L.line; c.lineWidth = 3; c.setLineDash([12, 9]); c.strokeRect(m + 100, 585, iw - 100, 185); c.setLineDash([])
  c.globalAlpha = 0.55; c.fillStyle = L.ink; c.font = `700 18px ${SANS}`; c.textAlign = 'center'; c.fillText('CARIMBE AQUI (COM CARINHO)', m + 100 + (iw - 100) / 2, 760)
  c.globalAlpha = 1; c.textAlign = 'left'
  c.font = `italic 600 25px ${SANS}`; c.fillText('Requerente: ' + d.visitor.name, m, 818, iw)

  if (d.rarity === 'raro' || d.rarity === 'dourado') {
    const cx = m + 42, cy = 665, r = 42
    c.fillStyle = d.rarity === 'raro' ? '#24469c' : '#b36a00'
    c.beginPath(); for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2, q = i % 2 ? r : r * 0.86; c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) } c.fill()
    c.fillRect(cx - 24, cy + 26, 18, 52); c.fillRect(cx + 6, cy + 26, 18, 52)
    c.fillStyle = '#fff'; c.font = `900 18px ${SANS}`; c.textAlign = 'center'; c.fillText(d.rarity === 'raro' ? 'RARO' : 'OURO', cx, cy + 7)
  }
  if (d.rarity === 'amaldicoado') {
    c.strokeStyle = '#c77dff'; c.lineWidth = 3
    for (let i = 0; i < 7; i++) {
      let x = Math.random() < 0.5 ? 0 : w, yy = Math.random() * h; const s = x ? -1 : 1
      c.beginPath(); c.moveTo(x, yy)
      for (let j = 0; j < 5; j++) { x += s * (6 + Math.random() * 14); yy += Math.random() * 34 - 17; c.lineTo(x, yy) }
      c.stroke()
    }
  }
}

export function drawMark(c: Ctx, w: number, h: number, q: Quality) {
  c.translate(w / 2, h / 2); c.textAlign = 'center'; c.textBaseline = 'middle'
  if (q === 'falhou') {
    c.fillStyle = '#d8322a'
    for (let i = 0; i < 16; i++) { c.globalAlpha = 0.05 + Math.random() * 0.1; c.beginPath(); c.ellipse(Math.random() * 180 - 90, Math.random() * 80 - 40, 20 + Math.random() * 60, 12 + Math.random() * 30, Math.random() * 3, 0, 7); c.fill() }
    return
  }
  const good = q === 'perfeito', text = good ? 'DEFERIDO' : 'CARIMBADO'
  const one = (alpha: number) => {
    c.globalAlpha = alpha; c.strokeStyle = c.fillStyle = good ? '#e0211a' : '#c23a30'
    c.lineWidth = 11; c.strokeRect(-218, -74, 436, 148); c.lineWidth = 4; c.strokeRect(-200, -57, 400, 114)
    c.font = `900 ${good ? 74 : 62}px ${SANS}`; c.fillText(text, 0, 4, 375)
  }
  if (q === 'torto') for (let i = 6; i > 0; i--) { c.save(); c.translate(i * 6, i * 3); one(0.09); c.restore() }
  one(good ? 1 : 0.82)
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = good ? 0.35 : 0.8 // falhas de tinta
  for (let i = 0; i < (good ? 60 : 240); i++) { c.beginPath(); c.arc(Math.random() * w - w / 2, Math.random() * h - h / 2, Math.random() * 3.2, 0, 7); c.fill() }
}

/** hits null = funcionando. */
export function drawMonitor(c: Ctx, w: number, h: number, hits: number | null, need: number) {
  if (hits === null) {
    c.fillStyle = '#06251a'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#5dffa0'; c.font = `700 25px ${MONO}`
    ;['C:\\REPARTICAO> fila.exe', 'Instalado em 1998', '', 'Buscando solução...', 'Nenhuma encontrada.'].forEach((t, i) => c.fillText(t, 26, 50 + i * 36, w - 52))
    c.strokeStyle = '#5dffa0'; c.lineWidth = 4; c.strokeRect(26, 238, w - 52, 104)
    c.textAlign = 'center'; c.font = `900 42px ${MONO}`; c.fillText('SISTEMA OK', w / 2, 286); c.font = `700 28px ${MONO}`; c.fillText('(quase)', w / 2, 324)
  } else {
    c.fillStyle = '#1237c9'; c.fillRect(0, 0, w, h)
    c.textAlign = 'center'; c.fillStyle = '#fff'
    c.font = `900 60px ${SANS}`; c.fillText('SISTEMA', w / 2, 82); c.fillText('FORA DO AR', w / 2, 148, w - 40)
    c.fillStyle = '#ffe14d'; c.font = `900 34px ${SANS}`; c.fillText('DÊ UNS TAPINHAS!', w / 2, 208, w - 40)
    c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(50, 238, w - 100, 48)
    c.fillStyle = '#7dff8e'; c.fillRect(57, 245, (w - 114) * Math.min(1, hits / need), 34)
    c.fillStyle = '#fff'; c.font = `900 44px ${SANS}`; c.fillText(`${hits}/${need}`, w / 2, 344)
  }
  c.globalAlpha = 0.13; c.fillStyle = '#000'
  for (let y = 0; y < h; y += 5) c.fillRect(0, y, w, 2)
}

export function drawLabel(text: string, bg: string, fg: string, size: number) {
  return (c: Ctx, w: number, h: number) => {
    c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.textAlign = 'center'; c.font = `900 ${size}px ${SANS}`
    const n = lines(c, text, w - 24).length
    wrap(c, text, w / 2, h / 2 + size * 0.36 - (n - 1) * size * 0.55, w - 24, size * 1.1)
  }
}
export function drawWood(c: Ctx, w: number, h: number) {
  c.fillStyle = '#a8693a'; c.fillRect(0, 0, w, h)
  const planks = 5
  for (let i = 0; i < planks; i++) {
    const y = i * h / planks
    c.globalAlpha = 0.16; c.fillStyle = i % 2 ? '#6d3c1a' : '#d6935a'; c.fillRect(0, y, w, h / planks)
    c.globalAlpha = 0.2; c.strokeStyle = '#5b3013'; c.lineWidth = 1.6
    for (let j = 0; j < 9; j++) {
      const yy = y + (j + Math.random()) * h / planks / 9, a = Math.random() * 6
      c.beginPath(); for (let x = 0; x <= w; x += 24) c.lineTo(x, yy + Math.sin(x / w * Math.PI * 2 + a) * 3); c.stroke()
    }
    c.globalAlpha = 0.6; c.fillStyle = '#4b2710'; c.fillRect(0, y, w, 3)
  }
}
export function drawGlow(c: Ctx, w: number, h: number) {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, w, h)
}
