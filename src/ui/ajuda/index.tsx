import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { createPortal } from 'react-dom'
import { PAGINAS } from '../../content/ajuda.ts'
import { clique } from '../util.ts'
import Figura from './Figuras.tsx'
import './ajuda.css'

export { Dicas } from './Dicas.tsx'

const ULTIMA = PAGINAS.length - 1

/** Como jogar. aoFechar: volta para quem abriu (hub ou pausa). */
export default function Ajuda({ aoFechar }: { aoFechar: () => void }) {
  const [pagina, setPagina] = useState(0)
  const raiz = useRef<HTMLDivElement>(null), corpo = useRef<HTMLDivElement>(null)
  const fechar = useRef(aoFechar); fechar.current = aoFechar
  const toque = useRef<{ x: number; y: number } | null>(null)
  const ir = (n: number) => { const p = Math.max(0, Math.min(ULTIMA, n)); if (p !== pagina) { clique(); setPagina(p) } }
  const irAgora = useRef(ir); irAgora.current = ir
  const paginaAgora = useRef(pagina); paginaAgora.current = pagina
  const sair = () => { clique(); fechar.current() }

  useEffect(() => { corpo.current?.scrollTo(0, 0) }, [pagina])
  useEffect(() => {
    const antes = document.activeElement
    raiz.current?.focus({ preventScroll: true })
    // Na captura e sem deixar passar: enquanto o folheto está aberto, nenhuma tecla chega ao jogo.
    const tecla = (e: KeyboardEvent) => {
      const el = raiz.current; if (!el) return
      e.stopImmediatePropagation()
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) { clique(); fechar.current() } }
      else if (e.key === 'ArrowRight') { e.preventDefault(); irAgora.current(paginaAgora.current + 1) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); irAgora.current(paginaAgora.current - 1) }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); corpo.current?.scrollBy(0, e.key === 'ArrowDown' ? 60 : -60) }
      else if (e.key === 'Tab') {
        const focos = [...el.querySelectorAll<HTMLElement>('button')].filter(b => b.offsetParent !== null)
        const a = focos[0], z = focos.at(-1), f = document.activeElement; if (!a || !z) return
        if (!el.contains(f) || (e.shiftKey ? f === a || f === el : f === z)) { e.preventDefault(); (e.shiftKey ? z : a).focus() }
      }
    }
    addEventListener('keydown', tecla, true)
    return () => {
      removeEventListener('keydown', tecla, true)
      requestAnimationFrame(() => { if (antes instanceof HTMLElement && antes !== document.body && antes.isConnected) antes.focus({ preventScroll: true }) }) // depois que quem abriu deixa de estar inert
    }
  }, [])

  const largou = (e: TouchEvent) => {
    const i = toque.current, t = e.changedTouches[0]; toque.current = null; if (!i || !t) return
    const dx = t.clientX - i.x; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(t.clientY - i.y) * 1.6) ir(pagina + (dx < 0 ? 1 : -1))
  }
  const p = PAGINAS[pagina]!, fim = pagina === ULTIMA
  // Direto na raiz da interface: quem abre pode estar girado, e isso prenderia o position: fixed.
  return createPortal(
    <div ref={raiz} className="aj-raiz" role="dialog" aria-modal="true" aria-labelledby="aj-titulo" tabIndex={-1} onMouseDown={e => e.stopPropagation()}>
      <div className="aj-folha">
        <header className="aj-topo">
          <h2 id="aj-titulo">Como jogar</h2>
          <button type="button" className="btn btn-icone" aria-label="Fechar" title="Fechar (Esc)" onClick={sair}><span aria-hidden="true">✕</span></button>
        </header>
        <nav className="aj-sumario" aria-label="Páginas">{PAGINAS.map((x, i) =>
          <button type="button" key={x.id} aria-current={i === pagina ? 'page' : undefined} onClick={() => ir(i)}>{x.aba}</button>)}</nav>
        <div ref={corpo} className="aj-corpo" onTouchStart={e => { const t = e.touches[0]; toque.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null }} onTouchEnd={largou}>
          <article key={p.id} className="aj-pagina">
            <h3>{p.titulo}</h3>
            <Figura id={p.id} />
            <ul className={p.id === 'controles' ? 'aj-teclas' : undefined}>{p.itens.map(i => <li key={i.forte}>
              {i.teclas ? <span className="aj-kbds">{i.teclas.map(t => <kbd key={t}>{t}</kbd>)}</span> : <span className="aj-icone" aria-hidden="true">{i.icone}</span>}
              <p><b>{i.forte}</b> {i.texto}</p>
            </li>)}</ul>
          </article>
        </div>
        <footer className="aj-pe">
          <button type="button" className="btn btn-papel" aria-disabled={pagina === 0} onClick={() => ir(pagina - 1)}>Anterior</button>
          <p role="status"><span className="aj-leitor">{p.titulo}. Página </span>{pagina + 1} de {PAGINAS.length}</p>
          <button type="button" className="btn btn-carimbo" onClick={() => fim ? sair() : ir(pagina + 1)}>{fim ? 'Entendi' : 'Próxima'}</button>
        </footer>
      </div>
    </div>, document.querySelector('.ui') ?? document.body)
}
