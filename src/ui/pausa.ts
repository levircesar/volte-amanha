import { create } from 'zustand'
import { actions, save, useGame } from '../game/engine.ts'

/** A pausa pega carona em `treeOpen`: é o estado em que o motor congela chefão, eventos e cliques. */
export const usePausa = create<{ aberta: boolean }>()(() => ({ aberta: false }))
export function pausar() {
  const s = useGame.getState(); if (!s.started || s.abertura || s.ended || s.treeOpen) return
  save(); usePausa.setState({ aberta: true }); actions.setTree(true)
}
export function retomar() { usePausa.setState({ aberta: false }); actions.setTree(false) }
export function sairParaInicio() { usePausa.setState({ aberta: false }); actions.menu() }
