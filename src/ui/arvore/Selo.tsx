import { memo } from 'react'
import type { CSSProperties } from 'react'
import { FAIXAS, RAMOS, progressoRamo } from './base.ts'
import type { Levels } from './base.ts'

/** Borda serrilhada dos selos grandes. */
const SERRA = 'M' + Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2, r = i % 2 ? 46.2 : 49.6; return `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}` }).join('L') + 'Z'
/** Um selo carimbado: a borda é o nível, um gomo por nível. O resto fica liso para o ícone aparecer. */
export const Selo = memo(function Selo({ nivel, max, grande }: { nivel: number; max: number; grande: boolean }) {
  const gomo = max > 1 ? 0.88 : 1
  const feito = nivel > 0 ? `${`${gomo} ${1 - gomo} `.repeat(nivel)}0 ${max}` : ''
  return <svg className="arv-tinta" viewBox="0 0 100 100" aria-hidden="true">
    {grande ? <path className="arv-fundo" d={SERRA} /> : <circle className="arv-fundo" cx="50" cy="50" r="48.5" />}
    <circle className="arv-gomos" cx="50" cy="50" r="42" pathLength={max} strokeDasharray={`${gomo} ${1 - gomo}`} transform="rotate(-90 50 50)" />
    {feito && <circle className="arv-gomos arv-feito" cx="50" cy="50" r="42" pathLength={max} strokeDasharray={feito} transform="rotate(-90 50 50)" />}
    <circle className="arv-miolo" cx="50" cy="50" r="35" />
  </svg>
})

/** Uma faixa por ramo, com a placa em cima e o ponto final embaixo: o ramo se lê de cima para baixo. */
export const Colunas = memo(function Colunas({ levels, clique }: { levels: Levels; clique: string }) {
  return <>{FAIXAS.map(f => {
    const r = RAMOS[f.b], { feitas, total, completo } = progressoRamo(f.b, levels)
    return <div key={f.b} data-faixa={f.b} className={'arv-faixa' + (completo ? ' arv-faixa-cheia' : '')} style={{ left: f.x - f.l / 2, top: f.y0, width: f.l, height: f.y1 - f.y0, '--ramo': r.cor } as CSSProperties} aria-hidden="true">
      <div className="arv-placa"><b>{r.icone} {r.nome}</b><span>{r.diz}</span>{f.b === 'fila' && <em>Agora: {clique} por carimbada</em>}</div>
      <p className="arv-ponto">{completo ? '✔ Ramo completo' : `Fim do ramo · ${feitas}/${total}`}</p>
    </div>
  })}</>
})

/** O carimbo que desce e bate no selo comprado. */
export function Carimbo() {
  return <svg className="arv-carimbo" viewBox="0 0 120 150" aria-hidden="true">
    <ellipse cx="60" cy="24" rx="25" ry="22" fill="#a65a2a" /><path d="M46 38Q56 70 38 100H82Q64 70 74 38Z" fill="#8d4a22" /><ellipse cx="51" cy="17" rx="8" ry="6" fill="#d18a52" />
    <rect x="34" y="96" width="52" height="9" rx="3" fill="#ffc93c" /><rect x="8" y="104" width="104" height="30" rx="8" fill="#d9954f" /><rect x="12" y="133" width="96" height="11" rx="4" fill="var(--ramo)" />
  </svg>
}
