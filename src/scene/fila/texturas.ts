import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { sorteio } from './geo.ts'

export function tela(w: number, h: number, pintar: (c: CanvasRenderingContext2D) => void, repetir = false) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  pintar(cv.getContext('2d')!)
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4
  if (repetir) t.wrapS = t.wrapT = RepeatWrapping
  return t
}

/** 8 m x 3,8 m: verde embaixo, creme em cima, pintura que ninguém terminou. */
export const texParede = () => tela(1024, 512, c => {
  const r = sorteio(7), W = 1024, H = 512, linha = H * 0.6
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e8d5ac'); g.addColorStop(0.55, '#f3e6c8'); g.addColorStop(1, '#e9d8b3')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  c.fillStyle = '#7fa893'; c.fillRect(0, linha, W, H - linha)
  for (let x = 0; x < W; x += 32) { // faixas de rolo que passaram do ponto ou pararam antes
    const d = Math.sin(x / W * Math.PI * 4) * 7 + (r() - 0.5) * 16
    c.fillStyle = d < 0 ? '#86af9a' : '#ead9b4'
    c.fillRect(x, d < 0 ? linha + d : linha, 33, Math.abs(d))
    c.fillStyle = `rgba(${r() > 0.5 ? '255,255,240' : '30,60,45'},${0.03 + r() * 0.05})`; c.fillRect(x, linha + 8, 32, H)
  }
  c.fillStyle = '#7fa893'
  for (let i = 0; i < 9; i++) { const x = r() * W; c.fillRect(x, linha - 26 - r() * 16, 22, 30) } // testes de cor
  c.fillStyle = '#ead9b4'
  for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(r() * W, linha + 40 + r() * 140, 4 + r() * 14, 3 + r() * 8, r() * 3, 0, 7); c.fill() } // descascados
  for (let i = 0; i < 26; i++) { // manchas
    const x = r() * W, y = r() * H, R = 20 + r() * 70, m = c.createRadialGradient(x, y, 0, x, y, R)
    m.addColorStop(0, 'rgba(110,80,40,.10)'); m.addColorStop(1, 'rgba(110,80,40,0)'); c.fillStyle = m; c.fillRect(x - R, y - R, 2 * R, 2 * R)
  }
  const b = c.createLinearGradient(0, H * 0.82, 0, H); b.addColorStop(0, 'rgba(40,40,20,0)'); b.addColorStop(1, 'rgba(40,40,20,.35)'); c.fillStyle = b; c.fillRect(0, H * 0.82, W, H)
}, true)

/** 4 m x 4 m de piso, 8 x 8 ladrilhos. */
export const texPiso = () => tela(1024, 1024, c => {
  const r = sorteio(21), n = 8, L = 128
  c.fillStyle = '#8d7a5c'; c.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const claro = (i + j) % 2 === 0, k = Math.round(r() * 10 - 5)
    c.fillStyle = claro ? `rgb(${232 + k},${214 + k},${176 + k})` : `rgb(${176 + k},${140 + k},${104 + k})`
    c.beginPath(); c.roundRect(i * L + 3, j * L + 3, L - 6, L - 6, 9); c.fill()
    c.fillStyle = 'rgba(255,250,225,.22)'; c.fillRect(i * L + 10, j * L + 8, L - 20, 5)
    if (r() < 0.12) { c.strokeStyle = 'rgba(70,50,30,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * L + 10, j * L + r() * L); c.lineTo(i * L + 60, j * L + r() * L); c.lineTo(i * L + 115, j * L + r() * L); c.stroke() }
  }
}, true)

/** Mancha radial: branca no centro, transparente na borda. */
export const texHalo = () => tela(128, 128, c => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, 128, 128)
})

/** Feixe: forte no topo, some na ponta e nas laterais. */
export const texFeixe = () => tela(128, 256, c => {
  const v = c.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,255,255,.95)'); v.addColorStop(0.5, 'rgba(255,255,255,.4)'); v.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = v; c.fillRect(0, 0, 128, 256)
  c.globalCompositeOperation = 'destination-in'
  const h = c.createLinearGradient(0, 0, 128, 0)
  for (const [p, a] of [[0, 0], [0.2, 0.9], [0.45, 1], [0.5, 0.55], [0.56, 1], [0.8, 0.9], [1, 0]] as const) h.addColorStop(p, `rgba(255,255,255,${a})`)
  c.fillStyle = h; c.fillRect(0, 0, 128, 256)
})

export const texCeu = () => tela(256, 256, c => {
  const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#dcdcdc'); g.addColorStop(0.55, '#ffffff'); g.addColorStop(1, '#f2f2f2') // sem cor: quem pinta é a hora (scene/hora.ts)
  c.fillStyle = g; c.fillRect(0, 0, 256, 256)
  const r = sorteio(4); c.fillStyle = 'rgba(120,100,92,.3)'
  for (let x = -8; x < 256; x += 20 + r() * 14) { const h = 20 + r() * 50; c.fillRect(x, 175 - h, 18 + r() * 16, 200) }
})

export const texRelogio = () => tela(256, 256, c => {
  c.fillStyle = '#fbf3dc'; c.fillRect(0, 0, 256, 256); c.translate(128, 128)
  c.fillStyle = '#2b2118'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 30px system-ui, sans-serif'
  for (let i = 1; i <= 60; i++) {
    const a = i / 30 * Math.PI, x = Math.sin(a), y = -Math.cos(a)
    if (i % 5 === 0) c.fillText(String(i / 5), x * 86, y * 86 + 1)
    c.beginPath(); c.arc(x * 112, y * 112, i % 5 ? 1.6 : 4, 0, 7); c.fill()
  }
  c.font = '700 13px system-ui, sans-serif'; c.fillStyle = '#d8322a'; c.fillText('HORA OFICIAL', 0, 34)
})
/** Folhinha de parede: o dia, em vermelho às sextas. */
export function pintarFolhinha(c: CanvasRenderingContext2D, dia: number) {
  const sexta = dia % 5 === 0
  c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d8322a'; c.fillRect(0, 0, 128, 34)
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fffaf0'; c.font = '900 24px system-ui, sans-serif'; c.fillText(sexta ? 'SEXTA' : 'DIA', 64, 18)
  c.fillStyle = sexta ? '#d8322a' : '#2b2118'; c.font = `900 ${dia > 99 ? 50 : 72}px system-ui, sans-serif`; c.fillText(String(dia), 64, 84)
}

function linhas(c: CanvasRenderingContext2D, texto: string, larg: number) {
  const out: string[] = []; let l = ''
  for (const p of texto.split(' ')) { const t = l ? l + ' ' + p : p; if (l && c.measureText(t).width > larg) { out.push(l); l = p } else l = t }
  out.push(l); return out
}
function fonteQueCabe(c: CanvasRenderingContext2D, texto: string, tam: number, larg: number) {
  c.font = `900 ${tam}px system-ui, sans-serif`
  while (tam > 30 && c.measureText(texto).width > larg) c.font = `900 ${tam -= 2}px system-ui, sans-serif`
}
interface Cartaz { titulo: string; texto: string; rodape: string; faixa: string; papel: string }
const CARTAZES: Cartaz[] = [
  { titulo: 'AVISO', texto: 'Este aviso substitui o aviso que explicava este aviso.', rodape: 'Aviso nº 4.812-B', faixa: '#d8322a', papel: '#fff8e4' },
  { titulo: 'PERDEU A SENHA?', texto: 'Retire uma senha para a fila das senhas perdidas.', rodape: 'Senha não inclusa', faixa: '#24469c', papel: '#fffdf2' },
  { titulo: 'HORÁRIO', texto: 'Aberto das 8h às 8h15. Almoço das 8h05 às 14h.', rodape: 'Sujeito a feriado', faixa: '#2f6b4f', papel: '#fdf1c9' },
  { titulo: 'PROIBIDO', texto: 'colar cartazes nesta parede.', rodape: 'Cartaz autorizado: via 3 de 7', faixa: '#d8322a', papel: '#ffe9e0' },
  { titulo: 'SUGESTÕES', texto: 'A caixa de sugestões foi retirada por sugestão da caixa.', rodape: 'Agradecemos o silêncio', faixa: '#c77b12', papel: '#fff8e4' },
  { titulo: 'SISTEMA FORA', texto: 'Previsão de volta: no sistema.', rodape: 'Tente ontem', faixa: '#24469c', papel: '#eaf1ff' },
  { titulo: 'FUNCIONÁRIO DO MÊS', texto: 'Resultado adiado por falta de funcionário.', rodape: 'Desde 1987', faixa: '#c77b12', papel: '#fdf1c9' },
]
const PLACAS = [['FILA ÚNICA', 'esta é a fila para entrar nela'], ['PRIORITÁRIO: TODOS', 'favor aguardar a sua prioridade']] as const

/** Atlas 2048x1024: cartazes em células de 512; a última célula tem duas placas largas. */
export const N_CARTAZES = CARTAZES.length
export function uvCartaz(i: number): readonly [number, number, number, number] { // u0,v0,u1,v1
  if (i < N_CARTAZES) { const x = i % 4, y = Math.floor(i / 4); return [x / 4, 1 - (y + 1) / 2, (x + 1) / 4, 1 - y / 2] }
  const k = i - N_CARTAZES; return [0.75, 0.25 - k * 0.25, 1, 0.5 - k * 0.25]
}
export const texCartazes = () => tela(2048, 1024, c => {
  c.textAlign = 'center'; c.textBaseline = 'middle'
  CARTAZES.forEach((k, i) => {
    c.save(); c.translate((i % 4) * 512, Math.floor(i / 4) * 512); c.beginPath(); c.rect(0, 0, 512, 512); c.clip()
    c.fillStyle = k.papel; c.fillRect(0, 0, 512, 512)
    c.fillStyle = k.faixa; c.fillRect(0, 0, 512, 128)
    fonteQueCabe(c, k.titulo, 74, 460); c.fillStyle = '#fff8e8'; c.fillText(k.titulo, 256, 68)
    c.fillStyle = '#2b2118'; c.font = '800 50px system-ui, sans-serif'
    const ls = linhas(c, k.texto, 440); ls.forEach((l, n) => c.fillText(l, 256, 290 + (n - (ls.length - 1) / 2) * 58))
    c.font = 'italic 600 28px system-ui, sans-serif'; c.fillStyle = k.faixa; c.fillText(k.rodape, 256, 472)
    c.fillStyle = 'rgba(235,215,150,.85)'; c.fillRect(-20, -6, 90, 30); c.fillRect(440, -6, 90, 30) // fita-crepe
    c.restore()
  })
  PLACAS.forEach(([a, b], i) => {
    const y = 512 + i * 256
    c.fillStyle = i ? '#24469c' : '#2f6b4f'; c.fillRect(1536, y, 512, 256)
    c.strokeStyle = '#fff3cf'; c.lineWidth = 8; c.strokeRect(1552, y + 16, 480, 224)
    c.fillStyle = '#fff3cf'; fonteQueCabe(c, a, 78, 440); c.fillText(a, 1792, y + 104)
    c.font = '700 30px system-ui, sans-serif'; c.fillText(b, 1792, y + 182)
  })
})

/** Painel do guichê: a senha chamada, ou um comentário quando algo foge da rotina. */
export function pintarPainel(c: CanvasRenderingContext2D, texto: string) {
  c.fillStyle = '#170b09'; c.fillRect(0, 0, 512, 192)
  c.fillStyle = '#ffc93c'; c.textBaseline = 'middle'; c.font = '900 40px system-ui, sans-serif'
  c.textAlign = 'left'; c.fillText('SENHA', 24, 32); c.textAlign = 'right'; c.font = '700 24px system-ui, sans-serif'; c.fillText('GUICHÊ 1 DE 1', 488, 33)
  let tam = 104; do c.font = `900 ${tam -= 4}px ui-monospace, Menlo, Consolas, monospace`; while (c.measureText(texto).width > 468 && tam > 30)
  c.fillStyle = '#ff5a36'; c.textAlign = 'center'; c.fillText(texto, 256, 126)
  c.fillStyle = 'rgba(23, 11, 9, .55)'; for (let k = 62; k < 192; k += 6) c.fillRect(0, k, 512, 2) // linhas de luz
}
