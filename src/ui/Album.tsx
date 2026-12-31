import { useState } from 'react'
import { useGame } from '../game/engine.ts'
import { FINAIS, type Final } from '../content/finais.ts'
import { CLASSES, classeDosDias } from '../content/expediente.ts'
import { useConta } from '../conta/index.ts'
import Dialogo from './Dialogo.tsx'
import { clique } from './util.ts'

export default function Album() {
  const vistos = useGame(s => s.finais)
  const historico = useConta(s => s.historico)
  /** Em quais ritmos a pessoa já viu este final, pelas partidas do histórico. */
  const ritmos = (id: string) => new Set(historico.filter(c => c.final === id && typeof c.conta?.dias === 'number').map(c => classeDosDias(c.conta.dias as number).id))
  const [aberto, setAberto] = useState<Final | null>(null)
  const n = FINAIS.filter(f => vistos.includes(f.id)).length
  return <section className="papel album" aria-labelledby="album-titulo">
    <header className="album-topo">
      <h2 id="album-titulo">Finais vistos</h2>
      <p className="album-conta"><b>{n}</b> de {FINAIS.length}</p>
    </header>
    <div className="album-selos" aria-hidden="true">{FINAIS.map(f => <i key={f.id} className={vistos.includes(f.id) ? 'foi' : ''} />)}</div>
    <p className="nota">{n === FINAIS.length ? 'Álbum completo. Favor autenticar em três vias.' : 'As melhorias que você completa mudam o final.'}</p>
    <ul className="album-lista">{FINAIS.map(f => <li key={f.id}>{vistos.includes(f.id)
      ? <button className="cromo visto" onClick={() => { clique(); setAberto(f) }}><span aria-hidden="true">{f.icone}</span><b>{f.nome}</b><Dias tem={ritmos(f.id)} /><small>Reler</small></button>
      : <div className="cromo"><span aria-hidden="true">?</span><b className="so-leitor">Final não visto.</b><small>{f.dica}</small></div>}</li>)}</ul>
    {aberto && <Dialogo titulo={`Final: ${aberto.nome}`} classe="releitura" aoFechar={() => setAberto(null)}>
      <span className="releitura-icone" aria-hidden="true">{aberto.icone}</span>
      <h2>{aberto.nome}</h2>
      {aberto.frases.slice(0, -1).map((f, i) => <p key={i}>{f}</p>)}
      <p><b>{aberto.frases.at(-1)}</b></p>
      <p className="remate">VOLTE AMANHÃ</p>
      <p className="nota">{aberto.motivo}</p>
      <p className="nota">{CLASSES.map(c => `${c.icone} ${c.faixa}${ritmos(aberto.id).has(c.id) ? ' ✔' : ''}`).join(' · ')}</p>
      <button className="btn btn-papel" onClick={() => { clique(); setAberto(null) }}>Fechar</button>
    </Dialogo>}
  </section>
}

/** Um selo por ritmo: rápido, no prazo e sem pressa nenhuma. */
function Dias({ tem }: { tem: Set<string> }) {
  const feitos = CLASSES.filter(c => tem.has(c.id))
  return <span className="cromo-dias" role="img" aria-label={feitos.length ? `Visto em ${feitos.map(c => c.faixa).join(', ')}` : 'Sem registro de dias'}>{CLASSES.map(c => <i key={c.id} className={tem.has(c.id) ? 'foi' : ''} title={c.faixa}>{c.icone}</i>)}</span>
}
