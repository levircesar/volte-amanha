import { useEffect } from 'react'
import { actions, useGame } from '../../game/engine.ts'
import { on } from '../../game/bus.ts'
import { usePausa } from '../pausa.ts'
import { memoria } from './base.ts'
import { Quadro } from './Quadro.tsx'
import './arvore.css'

export default function Arvore() {
  const pausa = usePausa(s => s.aberta) // a pausa também congela o jogo por treeOpen
  const aberta = useGame(s => s.treeOpen) && !pausa
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.matches('input, textarea, select, [contenteditable]')) return
      if (usePausa.getState().aberta) return
      const s = useGame.getState()
      if (e.key === 'Escape' && s.treeOpen) { e.preventDefault(); actions.setTree(false) }
      else if (e.key.toLowerCase() === 't' && s.started && !s.ended) { e.preventDefault(); actions.setTree(!s.treeOpen) }
    }
    addEventListener('keydown', tecla)
    const sair = on('buy', ({ upgrade }) => { memoria.ultimo = upgrade.id })
    return () => { removeEventListener('keydown', tecla); sair() }
  }, [])
  return aberta ? <Quadro /> : null
}
