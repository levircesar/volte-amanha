import { useEffect, useRef, useState } from 'react'
import { on } from '../game/bus.ts'
import { CENAS } from '../game/abertura.ts'
import { actions } from '../game/engine.ts'
import { clique } from './util.ts'

/** Prólogo: legendas por cima da sala, que vai enchendo. Emenda direto no jogo. */
export default function Abertura() {
  const [n, setN] = useState(-1), caixa = useRef<HTMLDivElement>(null)
  useEffect(() => on('abertura', setN), [])
  useEffect(() => {
    caixa.current?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); actions.abrirGuiche() } }
    addEventListener('keydown', tecla); return () => removeEventListener('keydown', tecla)
  }, [])
  const c = CENAS[n]
  return <div className="cinema abertura" role="dialog" aria-modal="true" aria-label="Prólogo" tabIndex={-1} ref={caixa}>
    <div className="legenda" aria-live="polite">{c && <div key={n}><p className={c.remate ? 'remate' : ''}>{c.texto}</p>{c.sub && <p className="sub">{c.sub}</p>}</div>}</div>
    <div className="cinema-pe"><button className="btn btn-pular" onClick={() => { clique(); actions.abrirGuiche() }}>Pular</button></div>
  </div>
}
