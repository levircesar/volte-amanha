import { on } from '../game/bus.ts'
import { useGame } from '../game/engine.ts'
import { pump } from './music.ts'
import * as sfx from './sfx.ts'
import { sleep, unlock, wake } from './synth.ts'

let started = false
/** Pode ser chamado antes de qualquer gesto: o AudioContext só nasce no primeiro toque ou tecla. */
export function initAudio(): void {
  if (started || typeof window === 'undefined' || typeof document === 'undefined') return
  started = true
  const gesture = () => unlock(useGame.getState().muted)
  // os ouvintes ficam: no toque, alguns navegadores só liberam no fim do gesto, e o iOS pode interromper o contexto
  for (const e of ['pointerdown', 'pointerup', 'keydown', 'click'] as const) window.addEventListener(e, gesture, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => document.hidden ? sleep() : wake())
  window.setInterval(pump, 25)

  on('impact', sfx.impact); on('charge', sfx.charge); on('nudge', sfx.nudge); on('faltou', () => sfx.nudge()); on('poder', sfx.poder); on('encosta', sfx.encosta); on('recarregou', sfx.recarregou); on('premio', sfx.premio); on('newDoc', sfx.newDoc)
  on('buy', sfx.buy); on('denied', sfx.denied); on('ui', sfx.ui)
  on('eventStart', sfx.eventStart); on('eventEnd', sfx.eventEnd); on('systemHit', sfx.systemHit); on('eventHit', sfx.eventHit); on('carimboFinal', sfx.carimboFinal)
  on('bossStart', sfx.bossStart); on('bossHit', sfx.bossHit); on('bossEnd', sfx.bossEnd)
  on('milestone', sfx.milestone); on('demoEnd', sfx.demoEnd); on('fimDia', sfx.fimDia); on('diaNovo', sfx.diaNovo); on('abertura', sfx.abertura)
}
