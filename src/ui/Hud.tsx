import { useEffect, useRef, useState } from 'react'
import { actions, ganhoDaHora, bloqueado, filaTravada, TRAVADA_PAGA, comboMult, fmt, isUnlocked, AUTO, DECRETO_RECARGA, falta, live, TOTAL_QUEUE, upgradeCost, useGame, type State, porClique as genteClique } from '../game/engine.ts'
import { on } from '../game/bus.ts'
import { melhorCompra } from '../game/dica.ts'
import type { Doc } from '../game/types.ts'
import { UPGRADES } from '../content/upgrades.ts'
import { MILESTONES, TICKER } from '../content/texts.ts'
import { pausar } from './pausa.ts'
import { clique, inteiro, num, porcento, RARIDADE, semMovimento, useMedia } from './util.ts'

const compraveis = (s: State) => UPGRADES.reduce((t, u) => {
  const l = s.levels[u.id] ?? 0
  return t + (l < u.max && isUnlocked(u, s.levels) && !bloqueado(u, s.levels) && s.coins >= upgradeCost(u, l) ? 1 : 0)
}, 0)

function Vales() {
  const texto = useGame(s => fmt(s.coins))
  const equipe = useGame(s => s.stats.autoRate)
  const valor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const pulo = (p: { gain: number }) => {
      if (p.gain <= 0 || semMovimento()) return
      valor.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22) rotate(-3deg)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' })
    }
    const fora = [on('impact', pulo), on('eventEnd', pulo), on('bossEnd', pulo)]
    return () => fora.forEach(f => f())
  }, [])
  return <div className="papel vales">
    <div className="vales-valor" ref={valor}><span aria-hidden="true">🥟</span><strong>{texto}</strong></div>
    <small>vales-coxinha</small>
    {equipe > 0 && <small className="equipe" title="A equipe trabalha enquanto você carimba">Equipe: +{equipe < 100 ? num(equipe, 1) : fmt(equipe)}/s carimbando</small>}
  </div>
}

/** Dia e hora do expediente. De dez em dez minutos; no fim da tarde, minuto a minuto. */
function Hora() {
  const dia = useGame(s => s.dia), min = useGame(s => { const m = Math.floor(s.hora * 60 + 0.01); return m >= 16 * 60 + 50 ? m : m - m % 10 })
  const extra = useGame(s => Math.round((ganhoDaHora(s) - 1) * 100))
  const h = `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`
  return <span className={'hora' + (min >= 16 * 60 + 50 ? ' no-fim' : '')} title={`Dia ${dia}, ${h}. O expediente fecha às 17h.${extra ? ` Nesta hora, +${extra}% de ganho.` : ''}`}>
    <span className="longo">Dia {dia} · {h}</span><span className="curto" aria-hidden="true">D{dia} {h}</span>{extra > 0 && <em>+{extra}%</em>}
  </span>
}

/** A batida e os poderes dela chegam juntos; acima disto já é outro clique. */
const MESMO_CLIQUE_MS = 40
/** O número desce rolando e o tamanho da leva salta ao lado: é a recompensa principal do clique. */
function Fila() {
  const served = useGame(s => s.served), travada = useGame(filaTravada)
  const conta = useRef<HTMLElement>(null), leva = useRef<HTMLElement>(null), cartao = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let visto = useGame.getState().served, id = 0, soma = 0, antes = 0
    const escreve = () => { if (conta.current) conta.current.textContent = inteiro(TOTAL_QUEUE - Math.round(visto)) }
    const quadro = () => {
      const alvo = useGame.getState().served, d = alvo - visto
      if (d) { visto = d < 0 || d < 0.6 || semMovimento() ? alvo : visto + Math.max(0.35, d * 0.13); escreve() }
      id = requestAnimationFrame(quadro)
    }
    escreve(); id = requestAnimationFrame(quadro)
    let nivelAntes = 0
    const saiu = (n: number) => {
      const el = leva.current; if (n <= 0 || !el) return
      const t = performance.now(), segue = t - antes < 750; soma = t - antes < MESMO_CLIQUE_MS ? soma + n : n; antes = t // só o que este clique tirou: a batida e os poderes que ela soltou
      const nivel = soma >= 20_000 ? 4 : soma >= 1000 ? 3 : soma >= 80 ? 2 : soma >= 10 ? 1 : 0
      const estoura = !segue || nivel > nivelAntes; nivelAntes = nivel // salto grande só quando nasce ou sobe de faixa
      el.textContent = `−${inteiro(soma)}`; el.className = `leva leva-${nivel}`
      el.getAnimations().forEach(a => a.cancel())
      if (semMovimento()) { el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], 1100); return }
      el.animate([{ opacity: 1, transform: estoura ? 'scale(1.4) rotate(-4deg)' : 'scale(1.08)' }, { opacity: 1, transform: 'scale(1)', offset: 0.16 }, { opacity: 1, transform: 'scale(1)', offset: 0.75 }, { opacity: 0, transform: 'translateY(12px) scale(.8)' }], { duration: 1150, easing: 'ease-out' })
      if (estoura) cartao.current?.animate([{ transform: 'none' }, { transform: `translateY(${2 + nivel * 2}px) scale(${1 + nivel * 0.012})`, offset: 0.25 }, { transform: 'none' }], { duration: 200, easing: 'ease-out' })
    }
    const fins = [on('impact', e => saiu(e.total)), on('poder', p => saiu(p.people))]
    return () => { cancelAnimationFrame(id); fins.forEach(f => f()) }
  }, [])
  const acabou = served >= TOTAL_QUEUE, prox = MILESTONES.find(m => m.at > served)?.at ?? TOTAL_QUEUE
  const base = MILESTONES.filter(m => m.at <= served).at(-1)?.at ?? 0, parte = acabou ? 1 : (served - base) / (prox - base)
  return <div className={'papel fila' + (travada ? ' travada' : '')} ref={cartao}>
    <Hora /><small>Fila</small><strong ref={conta} />
    <b className="leva" ref={leva} aria-hidden="true" />
    <div className="barra" role="progressbar" aria-label="Até o próximo prêmio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(parte * 100)}><i key={prox} style={{ transform: `scaleX(${parte})` }} /></div>
    <small className="meta">{acabou ? <span>Fila zerada!</span>
      : travada ? <span className="cadeado">🔒 Travou! Ganho ×{TRAVADA_PAGA}</span>
      : <span title={`Próximo prêmio em ${inteiro(prox - served)} pessoas. Já foi ${porcento(served)} da fila.`}>🎁 <b>{inteiro(prox - served)}</b></span>}</small>
  </div>
}

function Botoes() {
  const n = useGame(compraveis)
  const semMelhoria = useGame(s => Object.keys(s.levels).length === 0)
  const guia = semMelhoria && n > 0
  // a melhor compra já cabe no saldo? Uma olhada por segundo basta
  const [dica, setDica] = useState(false)
  useEffect(() => { const ver = () => { const s = useGame.getState(), u = s.foco ? melhorCompra(s) : null; setDica(!!u && s.coins >= upgradeCost(u)) }; ver(); const t = setInterval(ver, 1000); return () => clearInterval(t) }, [])
  return <div className="botoes">
    <button className="btn btn-icone" aria-label="Menu: pausar, som, ajuda e sair" title="Menu (Esc)" onClick={pausar}><i className="tres-riscos" aria-hidden="true" /></button>
    <button className={'btn btn-arvore' + (guia ? ' chama' : '')} aria-label={`Abrir melhorias, ${n} ${n === 1 ? 'disponível' : 'disponíveis'}${dica ? ', a melhor compra já cabe no saldo' : ''}`} title="Melhorias (T)" onClick={() => actions.setTree(true)}>
      <span aria-hidden="true">{dica ? '💡' : '🗂️'}</span><span className="rotulo">Melhorias</span>
      {n > 0 && <b className="selo" key={n}>{n}</b>}
    </button>
    {guia && <p className="papel seta-guia" role="status">Já dá para melhorar! Toque aqui.</p>}
  </div>
}

function Combo() {
  const combo = useGame(s => s.combo)
  const mult = useGame(s => comboMult(s))
  const calor = useGame(s => Math.min(1, s.combo / Math.max(1, s.stats.comboCap)))
  if (!combo) return null
  const nivel = calor >= 1 ? 3 : calor >= 0.6 ? 2 : calor >= 0.3 ? 1 : 0
  return <div className={`combo calor-${nivel}`} style={{ scale: String(0.85 + calor * 0.4) }}>
    <div key={nivel} className="combo-miolo">
      <strong>×{num(mult, 1)}</strong>
      <span>combo {combo}</span>
      <div className="barra"><i style={{ transform: `scaleX(${calor})` }} /></div>
    </div>
  </div>
}

/** Uma fala de vez em quando, com tempo de ler. Some quando há outro assunto na tela. */
const FALA_MS = 3200, SILENCIO_MS = 9000, SILENCIO_RARO_MS = 5000
function Balao() {
  const [doc, setDoc] = useState<Doc | null>(null)
  const ocupado = useGame(s => s.boss !== null || s.event !== null || s.olhar !== 0 || s.fechando)
  useEffect(() => {
    let ultima = -Infinity, some = 0
    const novo = (d: Doc) => {
      const t = performance.now(), raro = d.rarity !== 'comum' && d.rarity !== 'urgente'
      if (t - ultima < (raro ? SILENCIO_RARO_MS : SILENCIO_MS)) return
      ultima = t; setDoc(d); clearTimeout(some); some = window.setTimeout(() => setDoc(null), FALA_MS)
    }
    novo(useGame.getState().doc)
    const sair = on('newDoc', novo)
    return () => { sair(); clearTimeout(some) }
  }, [])
  if (!doc || ocupado) return null
  return <div className="balao" key={doc.key}>
    <strong>{doc.visitor.name}</strong>
    <p>{doc.line}</p>
    {doc.rarity !== 'comum' && <span className={`etiqueta r-${doc.rarity}`}>{RARIDADE[doc.rarity]}</span>}
  </div>
}

/** Tinta e papel que restam. Tocar recarrega antes da hora; vazio, o carimbo para até tocar aqui ou usar a tecla. */
function Insumo({ tipo }: { tipo: 'tinta' | 'papel' }) {
  const n = useGame(s => Math.max(0, s[tipo])), max = useGame(s => Math.round(s.stats[tipo === 'tinta' ? 'inkMax' : 'paperMax']))
  const auto = useGame(s => !!s.levels[AUTO[tipo]]), fresca = useGame(s => tipo === 'tinta' && s.fresca > 0)
  const nome = tipo === 'tinta' ? 'Tinta' : 'Papel', fino = useMedia('(pointer: fine)'), botao = useRef<HTMLButtonElement>(null)
  useEffect(() => on('faltou', t => { if (t === tipo && !semMovimento()) botao.current?.animate([0, -7, 7, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 260 }) }), [tipo])
  return <button ref={botao} className={`papel insumo ${tipo}${n <= 0 ? ' vazio' : n <= max * 0.25 ? ' pouco' : ''}${fresca ? ' fresca' : ''}`} disabled={auto} aria-label={auto ? `${nome} automático` : `${nome}: ${n} de ${max}. Recarregar`} title={auto ? 'Automático' : tipo === 'tinta' ? 'Molhar o carimbo (R)' : 'Pegar papel (F)'} onClick={e => { actions.recarregar(tipo); if (e.detail) e.currentTarget.blur() /* senão o espaço clicaria aqui, em vez de carimbar */ }}>
    <span aria-hidden="true">{tipo === 'tinta' ? '🖋️' : '📄'}</span>
    <span className="insumo-miolo"><small>{!auto && fino && <kbd>{tipo === 'tinta' ? 'R' : 'F'}</kbd>}{fresca ? 'Fresca ×2' : auto ? `${nome} auto` : nome}</small><span className="barra"><i style={{ transform: `scaleX(${Math.min(1, n / max)})` }} /></span></span>
    <b>{n}</b>
  </button>
}

/** Recarga do Decreto: enche e avisa quando o próximo clique leva 10 mil. */
function Decreto() {
  const tem = useGame(s => !!s.levels.decreto)
  const barra = useRef<HTMLElement>(null), conta = useRef<HTMLElement>(null), caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!tem) return
    let id = 0
    const quadro = () => {
      const falta = Math.max(0, live.decreto), texto = falta > 0 ? `${Math.ceil(falta)}s` : 'JÁ!'
      if (barra.current) barra.current.style.transform = `scaleX(${1 - falta / DECRETO_RECARGA})`
      if (conta.current && conta.current.textContent !== texto) conta.current.textContent = texto
      caixa.current?.classList.toggle('pronto', falta <= 0)
      id = requestAnimationFrame(quadro)
    }
    quadro(); return () => cancelAnimationFrame(id)
  }, [tem])
  if (!tem) return null
  return <div className="papel insumo decreto" ref={caixa} title="Decreto: −10 mil quando carregar">
    <span aria-hidden="true">📜</span>
    <span className="insumo-miolo"><small>Decreto</small><span className="barra"><i ref={barra} /></span></span>
    <b ref={conta} />
  </div>
}

/** Ao fechar a árvore, mostra quanto o clique cresceu. */
const porClique = () => Math.round(genteClique())
function Salto() {
  const [salto, setSalto] = useState<{ de: number; para: number; n: number } | null>(null)
  useEffect(() => {
    let antes = porClique(), some = 0
    const sair = useGame.subscribe((s, a) => {
      if (s.treeOpen === a.treeOpen) return
      if (s.treeOpen) { antes = porClique(); return }
      const para = porClique(); if (para <= antes || !s.started) return
      const de = antes; antes = para
      setSalto(v => ({ de, para, n: (v?.n ?? 0) + 1 })); clearTimeout(some); some = window.setTimeout(() => setSalto(null), 2400)
    })
    return () => { sair(); clearTimeout(some) }
  }, [])
  return salto && <div className="salto" key={salto.n} role="status"><small>Gente por clique</small><strong>{inteiro(salto.de)} <i aria-hidden="true">→</i> <b>{inteiro(salto.para)}</b></strong></div>
}

function Tutorial() {
  const vazio = useGame(s => s.stamps > 0 && !s.levels[AUTO[falta(s) ?? 'tinta']] ? falta(s) : null)
  const passo = useGame(s => s.boss ? 0 : s.stamps < 2 ? 1 : s.stamps < 6 ? 2 : 0)
  const fino = useMedia('(pointer: fine)')
  if (vazio) return <div className="papel dica chama-insumo" role="status" key={vazio}><strong>{vazio === 'tinta' ? 'Acabou a tinta!' : 'Acabou o papel!'}</strong><small>{fino ? <>Aperte <kbd>{vazio === 'tinta' ? 'R' : 'F'}</kbd> ou clique no medidor</> : 'Toque no medidor aqui embaixo'}</small></div>
  if (!passo) return null
  return <div className={'papel dica' + (passo === 2 ? ' solta' : '')} role="status">
    <strong>{passo === 1 ? 'Clique para carimbar!' : 'No verde, paga o triplo!'}</strong>
    {fino && passo === 1 && <small>Mouse ou <kbd>espaço</kbd></small>}
  </div>
}

function Letreiro() {
  const [i, setI] = useState(() => Math.floor(Math.random() * Math.max(1, TICKER.length)))
  const parado = useMedia('(prefers-reduced-motion: reduce)')
  useEffect(() => {
    if (!parado) return
    const t = setInterval(() => setI(n => n + 1), 9000)
    return () => clearInterval(t)
  }, [parado])
  const texto = TICKER.length ? TICKER[i % TICKER.length]! : ''
  return <div className="letreiro" aria-hidden="true">
    <span key={i} className={parado ? 'parado' : ''} style={{ animationDuration: `${12 + texto.length * 0.09}s` }} onAnimationEnd={() => { if (!parado) setI(n => n + 1) }}>{texto}</span>
  </div>
}

/** Setas para olhar a repartição. */
function Setas() {
  const olhar = useGame(s => s.olhar)
  const seta = (d: -1 | 1, nome: string) => <button className={`btn btn-papel seta-lado ${d < 0 ? 'esq' : 'dir'}`} aria-label={`Olhar para ${nome}`} title={d < 0 ? 'A ou ←' : 'D ou →'} onClick={() => { actions.virar(d); clique() }}>
    <span aria-hidden="true">{d < 0 ? '◀' : '▶'}</span><small>{nome}</small>
  </button>
  return <>{olhar > -1 && seta(-1, olhar ? 'Balcão' : 'Copa')}{olhar < 1 && seta(1, olhar ? 'Balcão' : 'Equipe')}</>
}

export default function Hud() {
  return <>
    <div className="hud"><Vales /><Fila /><Botoes /></div>
    <Combo />
    <Balao />
    <Tutorial />
    <div className="insumos"><Insumo tipo="tinta" /><Insumo tipo="papel" /><Decreto /></div>
    <Salto />
    <Setas />
    <Letreiro />
  </>
}
