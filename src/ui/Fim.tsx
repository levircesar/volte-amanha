import { useEffect, useRef, useState } from 'react'
import { actions, useGame } from '../game/engine.ts'
import { FINAIS } from '../content/finais.ts'
import { Relatorio } from './Relatorio.tsx'
import { emit } from '../game/bus.ts'
import { clique, duracao } from './util.ts'

/** Compasso da cena 3D: a última frase bate junto com o remate visual, que cai entre 8 e 9,5 s. */
const ESPERA = 1000, REMATE = 8500, REMATE_FICA = 3200, CARIMBO_FICA = 5200
/** Quem termina o jogo está clicando sem parar: cada legenda ignora cliques por um instante. */
const TRAVA = 900

let inedito = true
useGame.subscribe((s, antes) => { if (s.ended && !antes.ended && s.final) inedito = !antes.finais.includes(s.final) })

const classificar = (seg: number) => seg < 45 * 60 ? { nome: 'Suspeito de Eficiência', nota: 'Rápido demais. Abriram uma sindicância.' }
  : seg <= 75 * 60 ? { nome: 'Servidor Exemplar', nota: 'No prazo. O prazo foi definido depois.' }
  : { nome: 'Patrimônio da Repartição', nota: 'Já tem plaqueta de tombamento nas costas.' }

export default function Fim() {
  const id = useGame(s => s.final)
  const final = FINAIS.find(f => f.id === id) ?? FINAIS[0]!
  const [passo, setPasso] = useState(-1) // -1 = só a cena; n de frases = o carimbo; depois, a folha
  const total = final.frases.length, carimbo = passo === total, folha = passo > total
  const caixa = useRef<HTMLDivElement>(null), desde = useRef(0)
  useEffect(() => { desde.current = performance.now(); if (!folha) caixa.current?.focus({ preventScroll: true }) }, [passo, folha])
  useEffect(() => { if (carimbo) emit('carimboFinal', undefined) }, [carimbo])
  useEffect(() => {
    if (folha) return
    const t = setTimeout(() => setPasso(p => p + 1), passo < 0 ? ESPERA : carimbo ? CARIMBO_FICA : passo === total - 1 ? REMATE_FICA : (REMATE - ESPERA) / (total - 1))
    return () => clearTimeout(t)
  }, [passo, folha, final, total])
  const avancar = () => { if (passo >= 0 && !folha && performance.now() - desde.current > TRAVA) setPasso(p => p + 1) }
  const pular = () => setPasso(p => p < total ? total : 99) // pular a cena ainda passa pelo carimbo: ele é a piada
  const agir = useRef(avancar); agir.current = avancar
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (!e.repeat && !(e.target instanceof HTMLButtonElement) && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); agir.current() } else if (e.key === 'Escape') setPasso(p => p < total ? total : 99) }
    addEventListener('keydown', tecla); return () => removeEventListener('keydown', tecla)
  }, [total])
  if (folha) return <Folha />
  return <div className={'cinema' + (carimbo ? ' batido' : '')} role="dialog" aria-modal="true" aria-label={`Final: ${final.nome}`} tabIndex={-1} ref={caixa} onClick={avancar}>
    <div className="legenda" aria-live="polite">{passo >= 0 && !carimbo && <p key={passo} className={passo === total - 1 ? 'arma' : ''}>{final.frases[passo]}</p>}</div>
    {carimbo && <div className="volte" role="status"><strong>Volte<br />amanhã</strong><small>{final.motivo}</small></div>}
    <div className="cinema-pe">
      <span aria-hidden="true">{final.frases.map((_, i) => <i key={i} className={i <= passo ? 'foi' : ''} />)}</span>
      <button className="btn btn-pular" onClick={e => { e.stopPropagation(); clique(); pular() }}>{carimbo ? 'Ver relatório' : 'Pular cena'}</button>
    </div>
  </div>
}

function Folha() {
  const id = useGame(s => s.final), vistos = useGame(s => s.finais)
  const tempo = useGame(s => Math.floor(s.playSeconds))
  const final = FINAIS.find(f => f.id === id) ?? FINAIS[0]!, classe = classificar(tempo)
  const n = FINAIS.filter(f => vistos.includes(f.id)).length, falta = FINAIS.find(f => !vistos.includes(f.id))
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => { caixa.current?.focus({ preventScroll: true }) }, [])
  return <div className="fim" role="dialog" aria-modal="true" aria-labelledby="fim-nome" tabIndex={-1} ref={caixa}>
    <div className="papel fim-folha">
      <i className="furos" aria-hidden="true" />
      <p className="fim-conta">{inedito ? <>Final <b>{n} de {FINAIS.length}</b> descoberto</> : <>Final repetido · <b>{n} de {FINAIS.length}</b> no álbum</>}</p>
      <span className="releitura-icone" aria-hidden="true">{final.icone}</span>
      <h2 id="fim-nome">{final.nome}</h2>
      <div className="fim-classe"><small>Em {duracao(tempo)}, você foi classificado como</small><strong>{classe.nome}</strong><small>{classe.nota}</small></div>
      <Relatorio />
      <p className="nota">{falta ? <><b>Próximo final:</b> {falta.dica}</> : 'Você viu todos os finais. Pode ir para casa. Amanhã, volte.'}</p>
      <button className="btn btn-carimbo btn-grande" onClick={() => { clique(); actions.menu() }}>Voltar ao início</button>
    </div>
  </div>
}
