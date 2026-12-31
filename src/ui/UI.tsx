import { useEffect, type MouseEvent } from 'react'
import { useGame } from '../game/engine.ts'
import Titulo from './Titulo.tsx'
import Hud from './Hud.tsx'
import Avisos from './Avisos.tsx'
import Flutuantes from './Flutuantes.tsx'
import Abertura from './Abertura.tsx'
import Fechamento from './Fechamento.tsx'
import Fim from './Fim.tsx'
import Pausa from './Pausa.tsx'
import Arvore from './arvore/index.tsx'
import { Dicas } from './ajuda/index.tsx'
import { pausar, usePausa } from './pausa.ts'
import './ui.css'

/** Mouse e toque não dão foco a botões: assim o espaço continua sendo do carimbo. */
function semFoco(e: MouseEvent) {
  if (!(e.target as Element).closest('button')) return
  e.preventDefault()
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
}

export default function UI() {
  const started = useGame(s => s.started)
  const arvore = useGame(s => s.treeOpen)
  const fim = useGame(s => s.ended)
  const abertura = useGame(s => s.abertura)
  const fechando = useGame(s => s.fechando)
  const pausa = usePausa(s => s.aberta) && arvore && started
  useEffect(() => {
    // defaultPrevented: o mesmo Esc que fechou a árvore ou a pausa não abre outra coisa
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.repeat && !e.defaultPrevented && !useGame.getState().treeOpen) pausar() }
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc)
  }, [])
  return <div className="ui" onMouseDown={semFoco}>
    <svg width="0" height="0" className="defs" aria-hidden="true"><filter id="tinta-gasta" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".09 .13" numOctaves="3" seed="7" result="r" />
      <feColorMatrix in="r" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 6.6" result="m" />
      <feComposite in="SourceGraphic" in2="m" operator="in" />
    </filter></svg>
    {started && !fim && !abertura && <div className="jogo" inert={arvore}>
      <Flutuantes />
      <Hud />
      <Avisos />
      <Dicas />
    </div>}
    {started && !fim && fechando && <Fechamento />}
    {started && !fim && !abertura && <Arvore />}
    {started && abertura && <Abertura />}
    {pausa && <Pausa />}
    {fim && <Fim />}
    {!started && <Titulo />}
  </div>
}
