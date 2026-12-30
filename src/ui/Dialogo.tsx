import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'

/** Folha modal: prende o foco, fecha no Esc e devolve o foco a quem abriu. */
export default function Dialogo({ titulo, classe = '', aoFechar, children }: { titulo: string; classe?: string; aoFechar: () => void; children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null), fechar = useRef(aoFechar)
  useLayoutEffect(() => { fechar.current = aoFechar })
  useEffect(() => {
    const antes = document.activeElement
    caixa.current?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => {
      const el = caixa.current; if (!el || e.defaultPrevented) return
      if (e.key === 'Escape') { e.preventDefault(); fechar.current(); return }
      if (e.key !== 'Tab') return
      const bs = [...el.querySelectorAll<HTMLElement>('button:not(:disabled)')], a = document.activeElement
      const pri = bs[0], ult = bs.at(-1); if (!pri || !ult) return
      const fora = !el.contains(a) || a === el
      if (e.shiftKey ? fora || a === pri : fora || a === ult) { e.preventDefault(); (e.shiftKey ? ult : pri).focus() }
    }
    addEventListener('keydown', tecla)
    return () => { removeEventListener('keydown', tecla); requestAnimationFrame(() => { if (antes instanceof HTMLElement && antes !== document.body && antes.isConnected) antes.focus({ preventScroll: true }) }) }
  }, [])
  return <div className="cortina" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={caixa} onClick={e => { if (e.target === e.currentTarget) aoFechar() }}>
    <div className={`papel folha ${classe}`}>{children}</div>
  </div>
}
