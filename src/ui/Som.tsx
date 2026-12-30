import { actions, useGame } from '../game/engine.ts'
import { clique } from './util.ts'

export function BotaoSom() {
  const mudo = useGame(s => s.muted)
  return <button className="btn btn-papel" role="switch" aria-checked={!mudo} aria-label="Som" onClick={() => { actions.toggleMute(); clique() }}><span aria-hidden="true">{mudo ? '🔇' : '🔊'}</span> Som<span className="som-estado"> {mudo ? 'desligado' : 'ligado'}</span></button>
}
