import { memo } from 'react'
import type { CSSProperties, FocusEvent, MouseEvent, PointerEvent } from 'react'
import type { Upgrade } from '../../game/types.ts'
import { bloqueado, fmt, upgradeCost, useGame } from '../../game/engine.ts'
import { RAMOS, pos } from './base.ts'
import { Selo } from './Selo.tsx'
import type { ViaFila } from './formato.ts'

interface Props {
  u: Upgrade; aberto: boolean; nivel: number; descrito: boolean
  /** Como tira gente da fila, e quanto o próximo nível soma por carimbada. */ via: ViaFila | null; soma: string
  /** A compra que mais acelera a partida agora (`melhorCompra`). */ dica: boolean
  aoClicar: (id: string, e: MouseEvent) => void
  aoEntrar: (id: string, e: PointerEvent) => void
  aoSair: (id: string, e: PointerEvent) => void
  aoFocar: (id: string, e: FocusEvent) => void
  aoDesfocar: (id: string) => void
}
const PASSOS = 20

export const No = memo(function No({ u, aberto, nivel, descrito, via, soma, dica, aoClicar, aoEntrar, aoSair, aoFocar, aoDesfocar }: Props) {
  const max = nivel >= u.max, custo = useGame(s => upgradeCost(u, nivel, s.levels)) // o desconto da linha muda com qualquer compra
  // Quantizado: a ficha só renderiza de novo quando a barra anda 5%.
  const passo = useGame(s => !aberto || max ? 0 : s.coins >= custo ? PASSOS : Math.min(PASSOS - 1, Math.floor(s.coins / custo * PASSOS)))
  const preso = useGame(s => aberto && bloqueado(u, s.levels)), unica = !!u.excl && aberto && !max && !preso
  const dele = useGame(s => s.foco === u.branch)
  const pode = aberto && !max && !preso && passo === PASSOS
  const ramo = RAMOS[u.branch], p = pos(u)
  const rotulo = !aberto ? `${u.name}, ramo ${ramo.nome}, ainda bloqueada`
    : preso ? `${u.name}, bloqueada: você já tem outro cargo`
    : `${u.name}, ${unica ? 'cargo, só dá para ter um, ' : ''}ramo ${ramo.nome}, nível ${nivel} de ${u.max}, ` + (max ? 'nível máximo' : `custa ${fmt(custo)} vales-coxinha, ${pode ? 'dá para comprar' : 'saldo insuficiente'}`)
  const classe = ['arv-no', u.big && 'arv-grande', !aberto ? 'arv-sigilo' : preso ? 'arv-preso' : max ? 'arv-max' : pode ? 'arv-pode' : 'arv-caro', nivel > 0 && 'arv-tem', dele && 'arv-dele', dica && 'arv-dica', descrito && 'arv-escolhido'].filter(Boolean).join(' ')
  const extra = via === 'clique' ? (soma ? `, tira mais ${soma} por carimbada` : ', aumenta a gente por carimbada') : via ? ', ajuda a esvaziar a fila' : ''
  const torto = ((u.x * 7 + u.y * 13) % 5) * 3.5
  return (
    <button type="button" className={classe} data-no={u.id} aria-label={rotulo + extra + (dica ? ', melhor compra agora' : '')} aria-disabled={!pode} aria-describedby={descrito ? 'arv-detalhe' : undefined}
      style={{ left: p.x, top: p.y, '--ramo': ramo.cor, '--torto': `${torto}deg` } as CSSProperties}
      onClick={e => aoClicar(u.id, e)} onPointerEnter={e => aoEntrar(u.id, e)} onPointerLeave={e => aoSair(u.id, e)}
      onFocus={e => aoFocar(u.id, e)} onBlur={() => aoDesfocar(u.id)}>
      <span className="arv-ficha" data-ficha={u.id}>
        <span className="arv-selo">
          <Selo nivel={nivel} max={u.max} grande={!!u.big} />
          <span className="arv-icone">{u.icon}</span>
          {via === 'clique' && soma && <span className="arv-gente arv-via-clique" aria-hidden="true">👥<b>+{soma}</b></span>}
          {dica && <span className="arv-lampada" aria-hidden="true">💡 {pode ? 'Melhor compra' : 'Junte para esta'}</span>}
          {preso && <span className="arv-indeferido">INDEFERIDO</span>}
        </span>
        <span className="arv-etiqueta">
          {unica && <span className="arv-so-uma">Cargo: escolha só 1</span>}
          <span className="arv-nome">{u.name}</span>
          {preso ? <span className="arv-pe"><b>já tem cargo</b></span>
            : !aberto ? <span className="arv-pe arv-tranca">🔒 bloqueada</span> : <span className="arv-pe"><b>{nivel}/{u.max}</b>{max ? <b className="arv-ok">máximo</b> : <b className="arv-preco">🥟 {fmt(custo)}</b>}</span>}
          {aberto && !max && !pode && !preso && <span className="arv-barra"><i style={{ transform: `scaleX(${passo / PASSOS})` }} /></span>}
        </span>
      </span>
    </button>
  )
})
