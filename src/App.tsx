import { useEffect } from 'react'
import Scene from './scene/Scene.tsx'
import UI from './ui/UI.tsx'
import { actions, load, save, tick } from './game/engine.ts'

export default function App() {
  useEffect(() => {
    let raf = 0, last = performance.now()
    const loop = (t: number) => { tick((t - last) / 1000); last = t; raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    const down = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); actions.press() } }
    const lado = (e: KeyboardEvent) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'KeyR') actions.recarregar('tinta'); if (e.code === 'KeyF') actions.recarregar('papel'); if (e.code === 'ArrowLeft' || e.code === 'KeyA') actions.virar(-1); if (e.code === 'ArrowRight' || e.code === 'KeyD') actions.virar(1) }
    addEventListener('keydown', lado)
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') actions.release() }
    const rel = () => actions.release()
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('pointerup', rel); addEventListener('pointercancel', rel); addEventListener('blur', rel); addEventListener('pagehide', save)
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', down); removeEventListener('keydown', lado); removeEventListener('keyup', up); removeEventListener('pointerup', rel); removeEventListener('pointercancel', rel); removeEventListener('blur', rel); removeEventListener('pagehide', save) }
  }, [])
  return <>
    <div className="palco" style={{ position: 'fixed', inset: 0, touchAction: 'none' }} onPointerDown={() => actions.press()}><Scene /></div>
    <UI />
  </>
}
