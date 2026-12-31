import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FocusEvent, MouseEvent, PointerEvent as PE } from 'react'
import type { Branch } from '../../game/types.ts'
import { actions, bloqueado, computeStats, fmt, porClique, upgradeCost, useGame } from '../../game/engine.ts'
import { melhorCompra } from '../../game/dica.ts'
import { on } from '../../game/bus.ts'
import { ORDEM, PASSO_RAMO, centroRamo } from '../../content/upgrades.ts'
import { CELULA_X, CELULA_Y, FAIXAS, POR_ID, RAMOS, SELO_Y, meio, nodoInicial, pos, poucoMovimento, progressoRamo, visiveis } from './base.ts'
import type { Levels, Visivel } from './base.ts'
import { Carimbo, Colunas } from './Selo.tsx'
import { Especialidade, FraseEspecialidade } from './Especialidade.tsx'
import { No } from './No.tsx'
import { Detalhe, Estouro } from './Detalhe.tsx'
import { cliqueCom, gente, viaFila } from './formato.ts'

type Via = 'mouse' | 'toque' | 'foco'
interface Selecao { id: string; via: Via }
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const FOLGA = 16
/** O quadro parado, em px do mundo: a largura de todas as colunas, quanto dela fica à esquerda da Fila, o alto (Crachá) e o fim da coluna mais funda. */
const LARGURA = CELULA_X * (PASSO_RAMO * (ORDEM.length - 1) + 2.08), ESQUERDA = CELULA_X * (PASSO_RAMO * ORDEM.indexOf('fila') + 1.04), ALTO = -96, FUNDO = Math.max(...FAIXAS.map(f => f.y1)) + 60
const MARGEM = 14, RODAPE = 60
interface Tela { w: number; h: number; z: number }
/** Tela larga: todas as colunas lado a lado. Estreita: uma coluna por vez, e as outras ficam ao lado. */
const caber = (w: number, h: number): Tela => ({ w, h, z: w >= 900 ? Math.max(0.42, Math.min(0.9, (w - MARGEM * 2) / LARGURA)) : entre(w / (CELULA_X * 2.35), 0.5, 0.85) })

/** O mesmo cartão do jogo (`Vales` em Hud.tsx), no mesmo canto: o olho não precisa procurar. */
function Saldo() {
  const t = useGame(s => fmt(s.coins))
  return <div className="papel vales arv-saldo" role="img" aria-label={`Saldo: ${t} vales-coxinha`}><div className="vales-valor"><span>🥟</span><strong>{t}</strong></div><small>vales-coxinha</small></div>
}

const Fios = memo(function Fios({ vis, levels }: { vis: Visivel[]; levels: Levels }) {
  const mostra = new Set(vis.map(v => v.u.id))
  return <svg className="arv-fios" width="1" height="1" aria-hidden="true">{vis.flatMap(({ u, aberto }) => u.requires.filter(r => mostra.has(r)).map(r => {
    const a = pos(POR_ID.get(r)!), b = pos(u); a.y += SELO_Y; b.y += SELO_Y; const dono = !!levels[r] && !!levels[u.id]
    const mx = (a.x + b.x) / 2 + (a.x === b.x ? 9 : 0), my = (a.y + b.y) / 2 + 16
    const d = r === 'raiz' ? `M0 0V${CELULA_Y * 0.56}H${b.x}V${CELULA_Y * 0.72}` : `M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}`
    return <g key={r + '>' + u.id} className={dono ? 'arv-fio-dono' : aberto && levels[r] ? 'arv-fio-livre' : 'arv-fio-sigilo'} style={{ '--ramo': RAMOS[u.branch].cor } as CSSProperties}>
      <path className="arv-fio" d={d} />
    </g>
  }))}</svg>
})

export function Quadro() {
  const levels = useGame(s => s.levels), foco = useGame(s => s.foco)
  // com o quadro aberto o saldo só muda ao comprar, então a conta é rara
  const moedas = useGame(s => s.coins), dica = useMemo(() => foco ? melhorCompra(useGame.getState()) : null, [levels, foco, moedas])
  const vis = useMemo(() => visiveis(levels), [levels])
  const naFila = useMemo(() => new Map(vis.map(({ u }) => { const via = viaFila(u), [a, b] = via === 'clique' ? cliqueCom(u, levels) : [0, 0]; return [u.id, { via, soma: b > a ? gente(b - a) : '' }] })), [vis, levels])
  const [selBruta, setSel] = useState<Selecao | null>(null)
  const [golpe, setGolpe] = useState<{ n: number; id: string } | null>(null)
  const [aviso, setAviso] = useState('')
  const [armado, setArmado] = useState<string | null>(null) // escolha única pede um segundo clique
  const armadoRef = useRef<string | null>(null)
  const armar = (id: string | null) => { armadoRef.current = id; setArmado(id) }
  const atual = selBruta ? vis.find(v => v.u.id === selBruta.id) : undefined
  const sel = atual ? selBruta : null

  const raiz = useRef<HTMLDivElement>(null), vp = useRef<HTMLDivElement>(null)
  const topo = useRef<HTMLElement>(null), cartao = useRef<HTMLDivElement>(null)
  const [tela, setTela] = useState<Tela>(() => caber(innerWidth, innerHeight))
  const telaRef = useRef(tela); telaRef.current = tela
  const clique = useMemo(() => gente(porClique(computeStats(levels))), [levels])
  const selRef = useRef<Selecao | null>(null)
  const med = useRef({ topo: 64, cw: 0, ch: 0 })
  const focado = useRef<string | null>(null), ponteiro = useRef('mouse')
  /** Até quando o atalho da dica está rolando o quadro: ficha que passa sob o mouse parado não rouba o cartão. */
  const rolando = useRef(0)

  /** Largo: cartão flutua ao lado da ficha. Celular: encosta embaixo (em pé) ou à direita (deitado). */
  const doca = () => { const { innerWidth: w, innerHeight: h } = window; return w >= 900 ? null : w > h && h < 560 ? 'direita' : 'baixo' }
  /** Onde a ficha está na tela, já contando a rolagem. */
  const retangulo = (id: string) => {
    const u = POR_ID.get(id)!, p = pos(u), m = meio(u), { z } = telaRef.current, el = vp.current!
    const x = MARGEM + ESQUERDA * z - el.scrollLeft, y = med.current.topo - ALTO * z - el.scrollTop
    return { x0: (p.x - m.w) * z + x, x1: (p.x + m.w) * z + x, y0: (p.y - m.h) * z + y, y1: (p.y + m.h) * z + y }
  }
  const posicionar = useCallback(() => {
    const el = cartao.current, s = selRef.current; if (!el || !s || !vp.current) return
    const { innerWidth: w, innerHeight: h } = window, { cw, ch, topo: t } = med.current, d = doca()
    if (d) {
      const r = retangulo(s.id)
      const lado = d === 'baixo' ? (r.y1 > h - ch - 44 ? 'cima' : 'baixo') : (r.x1 > w - cw - 60 ? 'esquerda' : 'direita')
      if (el.dataset.lado !== lado) { el.dataset.lado = lado; el.style.transform = '' }
      return
    }
    const r = retangulo(s.id)
    if (el.dataset.lado !== 'solto') el.dataset.lado = 'solto'
    const dir = r.x1 + FOLGA, esq = r.x0 - FOLGA - cw
    const x = dir + cw <= w - 10 ? dir : esq
    el.style.transform = `translate(${Math.round(entre(x, 10, w - cw - 10))}px, ${Math.round(entre((r.y0 + r.y1 - ch) / 2, t + 8, Math.max(t + 8, h - ch - 12)))}px)`
  }, [])

  const rolar = (x: number, y: number, imediato = false) => vp.current!.scrollTo({ left: x, top: y, behavior: imediato || poucoMovimento() ? 'instant' : 'smooth' })
  /** Rola o mínimo para a ficha caber na área livre (sem topo e sem cartão). */
  const revelar = useCallback((id: string) => {
    const el = vp.current!, { innerWidth: w, innerHeight: h } = window, { cw, ch, topo: t } = med.current, d = doca(), r = retangulo(id)
    const x0 = 12, y0 = t + 12, x1 = w - 16 - (d === 'direita' ? cw + 24 : 0), y1 = h - 16 - (d === 'baixo' ? ch + 24 : 0)
    const eixo = (a: number, b: number, l0: number, l1: number) => a < l0 ? a - l0 : b > l1 ? b - l1 : 0
    const dx = eixo(r.x0, r.x1, x0, x1), dy = eixo(r.y0, r.y1, y0, y1)
    if (dx || dy) rolar(el.scrollLeft + dx, el.scrollTop + dy)
  }, [])
  /** Rola até o ramo; a ficha pedida fica no terço de cima, e no começo do ramo a placa aparece inteira. */
  const mostrar = (b: Branch, y: number, imediato = false) => {
    const { w, h, z } = telaRef.current
    rolar(MARGEM + (ESQUERDA + centroRamo(b) * CELULA_X) * z - w / 2, y <= 3 ? (w < 900 && !imediato ? (CELULA_Y * 0.62 - ALTO) * z : 0) : (y * CELULA_Y - ALTO) * z - h * 0.4, imediato)
  }

  // Tamanho da tela. Parada: quem anda é a rolagem do navegador.
  useLayoutEffect(() => {
    const el = vp.current!
    const medir = () => {
      med.current.topo = topo.current!.offsetHeight; raiz.current!.style.setProperty('--arv-topo', `${med.current.topo}px`)
      const n = caber(el.clientWidth, el.clientHeight), a = telaRef.current
      if (n.w !== a.w || n.h !== a.h) setTela(n)
      posicionar()
    }
    medir()
    const ro = new ResizeObserver(medir); ro.observe(el); ro.observe(topo.current!)
    return () => ro.disconnect()
  }, [])
  // Abre no alto; se a última compra está lá embaixo, já desce até ela.
  const abriu = useRef(false)
  useLayoutEffect(() => {
    if (abriu.current || telaRef.current.w !== vp.current!.clientWidth) return
    abriu.current = true
    const u = nodoInicial(useGame.getState().levels), v = u?.requires.length ? u : null
    const cabe = !v || (pos(v).y + 90 - ALTO) * tela.z < tela.h - 20
    mostrar(v ? v.branch : 'fila', cabe ? 0 : v.y, true)
  }, [tela])

  // Setas do teclado andam para a ficha mais próxima naquela direção.
  useEffect(() => {
    const seta = (e: KeyboardEvent) => {
      const d = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as Record<string, [number, number]>)[e.key]; if (!d) return
      e.preventDefault()
      const daqui = POR_ID.get(focado.current ?? '')
      let melhor = daqui ? undefined : nodoInicial(useGame.getState().levels)?.id, menor = Infinity
      if (daqui) for (const { u } of vis) {
        const x = u.x - daqui.x, y = u.y - daqui.y, frente = x * d[0] + y * d[1], lado = Math.abs(x * d[1]) + Math.abs(y * d[0])
        if (frente > 0 && frente >= lado * 0.5 && frente + lado * 1.6 < menor) { menor = frente + lado * 1.6; melhor = u.id }
      }
      if (melhor) raiz.current?.querySelector<HTMLElement>(`[data-no="${CSS.escape(melhor)}"]`)?.focus({ preventScroll: true })
    }
    addEventListener('keydown', seta); return () => removeEventListener('keydown', seta)
  }, [vis])

  // Foco entra no diálogo, fica nele, e volta para quem abriu.
  useLayoutEffect(() => {
    const antes = document.activeElement
    raiz.current!.focus({ preventScroll: true })
    const tab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !raiz.current) return
      const bs = [...raiz.current.querySelectorAll<HTMLElement>('button:not(:disabled)')], a = document.activeElement
      const pri = bs[0], ult = bs[bs.length - 1]; if (!pri || !ult) return
      const fora = !raiz.current.contains(a)
      if (e.shiftKey ? fora || a === pri || a === raiz.current : fora || a === ult) { e.preventDefault(); (e.shiftKey ? ult : pri).focus() }
    }
    addEventListener('keydown', tab)
    // No quadro seguinte o HUD já deixou de ser inert e aceita foco.
    return () => { removeEventListener('keydown', tab); requestAnimationFrame(() => { if (antes instanceof HTMLElement && antes !== document.body && antes.isConnected) antes.focus({ preventScroll: true }) }) }
  }, [])

  // Cartão novo: mede, posiciona e, sem mouse, traz a ficha para a área livre.
  useLayoutEffect(() => {
    selRef.current = sel
    const el = cartao.current; if (!sel || !el) return
    const medir = () => { med.current.cw = el.offsetWidth; med.current.ch = el.offsetHeight; posicionar() }
    medir(); medir() // a primeira escolhe a doca, que muda o tamanho
    if (sel.via !== 'mouse') { revelar(sel.id); posicionar() }
    const ro = new ResizeObserver(medir); ro.observe(el)
    return () => ro.disconnect()
  }, [sel?.id, sel?.via])

  const tremer = useCallback((id: string, forte: boolean) => {
    if (poucoMovimento()) return
    const d = forte ? 9 : 5
    const quadros = [0, -d, d, -d * 0.6, d * 0.4, 0].map((x, i) => ({ translate: `${x}px ${forte ? 0 : (i % 2) * 4}px` }))
    for (const el of [raiz.current?.querySelector(`[data-ficha="${CSS.escape(id)}"]`), cartao.current]) el?.animate(quadros, { duration: forte ? 320 : 240, easing: 'ease-out' })
  }, [])

  useEffect(() => {
    let n = 0, t = 0
    const sair = on('buy', ({ upgrade, level }) => {
      setGolpe({ n: ++n, id: upgrade.id }); setAviso(`Deferido: ${upgrade.name}, nível ${level} de ${upgrade.max}.`)
      tremer(upgrade.id, false)
      clearTimeout(t); t = window.setTimeout(() => setGolpe(null), 1000)
    })
    return () => { sair(); clearTimeout(t) }
  }, [])

  useEffect(() => { armar(null) }, [sel?.id])

  const comprar = useCallback((id: string) => {
    const u = POR_ID.get(id), s = useGame.getState(); if (!u || (s.levels[id] ?? 0) >= u.max) return
    if (u.excl && armadoRef.current !== id && !bloqueado(u, s.levels) && s.coins >= upgradeCost(u)) { armar(id); setAviso('Só dá para ter um cargo, sem volta. Acione de novo para confirmar.'); tremer(id, false); return }
    armar(null)
    if (!actions.buy(id)) { tremer(id, true); setAviso('Indeferido.') }
  }, [])

  // detail 0 = teclado; toque só seleciona, a compra é no cartão.
  const aoClicar = useCallback((id: string, e: MouseEvent) => {
    if (e.detail !== 0 && ponteiro.current !== 'mouse') {
      setSel({ id, via: 'toque' })
    }
    else comprar(id)
  }, [])
  const aoEntrar = useCallback((id: string, e: PE) => { if (e.pointerType === 'mouse' && performance.now() > rolando.current) setSel({ id, via: 'mouse' }) }, [])
  const aoSair = useCallback((_: string, e: PE) => { if (e.pointerType === 'mouse') setSel(s => s?.via === 'toque' ? s : focado.current ? { id: focado.current, via: 'foco' } : null) }, [])
  const aoFocar = useCallback((id: string, e: FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) { focado.current = id; setSel({ id, via: 'foco' }) } }, [])
  const aoDesfocar = useCallback((id: string) => { if (focado.current === id) { focado.current = null; setSel(s => s?.id === id && s.via === 'foco' ? null : s) } }, [])

  const cliqueFora = (e: MouseEvent) => { if (!(e.target as Element).closest('[data-no]')) setSel(null) }
  const irRamo = (b: Branch) => {
    const doRamo = vis.filter(v => v.u.branch === b && v.u.requires.length), v = doRamo.find(x => x.aberto && (levels[x.u.id] ?? 0) < x.u.max) ?? doRamo[0]; if (!v) return
    mostrar(b, v.u.y)
    if (!poucoMovimento()) raiz.current?.querySelector(`[data-faixa="${b}"]`)?.animate([{ outline: '0 solid transparent' }, { outline: `10px solid ${RAMOS[b].cor}`, offset: 0.3 }, { outline: '0 solid transparent' }], 700)
  }
  const alvoGolpe = golpe ? POR_ID.get(golpe.id) : undefined

  return (
    <div ref={raiz} className={'arv-raiz' + (foco ? ' arv-com-foco' : '')} role="dialog" aria-modal="true" aria-labelledby="arv-titulo" tabIndex={-1}>
      <header ref={topo} className="arv-topo">
        <Saldo />
        <h2 id="arv-titulo">Plano de Carreira</h2>
        <nav className="arv-legenda" aria-label="Ramos da árvore">{ORDEM.map(b => {
          const { feitas, total, completo } = progressoRamo(b, levels)
          return <button type="button" key={b} className={completo ? 'arv-completo' : foco === b ? 'arv-meu' : ''} style={{ '--ramo': RAMOS[b].cor } as CSSProperties}
            title={completo ? 'Ramo completo: vale um final' : 'Melhorias no máximo. Completar o ramo muda o final'} aria-label={`Ir para o ramo ${RAMOS[b].nome}: ${feitas} de ${total} melhorias no máximo${completo ? ', completo' : ''}`} onClick={() => irRamo(b)}>
            <span aria-hidden="true">{completo ? '✔' : foco === b ? '🎓' : RAMOS[b].icone}</span><span className="arv-ramo-nome">{RAMOS[b].nome}</span><b>{feitas}/{total}</b>
            <i className="arv-ramo-barra" aria-hidden="true"><i style={{ transform: `scaleX(${feitas / total})` }} /></i>
          </button>
        })}</nav>
        <button type="button" className="arv-fechar" aria-label="Fechar a árvore (Esc)" onClick={() => actions.setTree(false)}>✕</button>
      </header>
      <div ref={vp} className="arv-vista" onPointerDown={e => { ponteiro.current = e.pointerType }} onClick={cliqueFora} onScroll={posicionar}>
        <div className="arv-palco" style={{ width: LARGURA * tela.z + MARGEM * 2, height: (FUNDO - ALTO) * tela.z + RODAPE }}>
        <div className="arv-camada" style={{ transform: `translate(${MARGEM + ESQUERDA * tela.z}px, ${-ALTO * tela.z}px) scale(${tela.z})` }}>
          <Colunas levels={levels} clique={clique} />
          <Fios vis={vis} levels={levels} />
          <Especialidade levels={levels} />
          {vis.map(({ u, aberto }) => <No key={u.id} u={u} aberto={aberto} nivel={levels[u.id] ?? 0} descrito={sel?.id === u.id} via={naFila.get(u.id)!.via} soma={naFila.get(u.id)!.soma} dica={dica?.id === u.id}
            aoClicar={aoClicar} aoEntrar={aoEntrar} aoSair={aoSair} aoFocar={aoFocar} aoDesfocar={aoDesfocar} />)}
          {golpe && alvoGolpe && <span key={'golpe' + golpe.n} className="arv-golpe-no" style={{ left: pos(alvoGolpe).x, top: pos(alvoGolpe).y + SELO_Y, '--ramo': RAMOS[alvoGolpe.branch].cor } as CSSProperties}><Estouro /><Carimbo /></span>}
        </div>
        </div>
      </div>
      <FraseEspecialidade levels={levels} />
      {dica && !(sel && sel.via === 'toque') && <button type="button" className="arv-atalho" onClick={() => { rolando.current = performance.now() + 900; setSel({ id: dica.id, via: 'toque' }) }}>💡 {moedas >= upgradeCost(dica) ? 'Melhor compra' : 'Junte para'}: <b>{dica.name}</b> <small>({RAMOS[dica.branch].nome})</small></button>}
      {atual && sel && <Detalhe key={sel.id} ref={cartao} u={atual.u} aberto={atual.aberto} levels={levels} toque={sel.via === 'toque'} golpe={golpe?.id === sel.id ? golpe.n : 0} armado={armado === sel.id} comprar={comprar} />}
      <p className="arv-so-leitor" role="status">{aviso}</p>
    </div>
  )
}
