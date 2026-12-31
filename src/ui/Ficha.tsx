import { useState } from 'react'
import { apagarConta, sair, temLogin, useConta, type Corrida } from '../conta/index.ts'
import { FINAIS } from '../content/finais.ts'
import { useGame } from '../game/engine.ts'
import Dialogo from './Dialogo.tsx'
import { BotaoGoogle } from './Entrar.tsx'
import { clique, dataHora, duracao, inteiro } from './util.ts'

/** Quem é a pessoa, o que ela já terminou e a porta de saída da conta. */
export default function Ficha({ aoFechar }: { aoFechar: () => void }) {
  const jogador = useConta(s => s.jogador), situacao = useConta(s => s.situacao), historico = useConta(s => s.historico), erro = useConta(s => s.erro)
  const vistos = useGame(s => s.finais)
  const [pergunta, setPergunta] = useState<'sair' | 'apagar' | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const lista = [...historico].sort((a, b) => b.em - a.em)
  const melhor = lista.length ? Math.min(...lista.map(c => c.playSeconds)) : null

  const fazer = async (o: () => Promise<boolean>, negado: 'sair' | null) => {
    clique(); setOcupado(true)
    try { if (await o()) { aoFechar(); return } setPergunta(negado) } catch { setPergunta(null) }
    setOcupado(false)
  }

  return <Dialogo titulo="Minha ficha" classe="ficha" aoFechar={() => { if (!ocupado) aoFechar() }}>
    <h2>Minha ficha</h2>
    {jogador ? <p className="ficha-quem"><b>{jogador.nome}</b><small>{jogador.email}</small></p>
      : <p>Servidor anônimo. A ficha fica só neste navegador.</p>}
    {!jogador && temLogin && <BotaoGoogle />}
    <dl className="ficha-resumo">
      <div><dt>Concluídas</dt><dd>{inteiro(lista.length)}</dd></div>
      <div><dt>Melhor tempo</dt><dd>{melhor === null ? 'Nenhum' : duracao(melhor)}</dd></div>
      <div><dt>Finais vistos</dt><dd>{FINAIS.filter(f => vistos.includes(f.id)).length} de {FINAIS.length}</dd></div>
    </dl>
    <h3>Partidas concluídas</h3>
    {lista.length ? <ol className="ficha-lista">{lista.map(c => <Linha key={c.id} c={c} />)}</ol>
      : <p className="nota">Nada consta. Zere a fila uma vez e volte aqui.</p>}
    {erro && <p className="salvo sem" role="alert">{erro}</p>}
    <button className="btn btn-carimbo" disabled={ocupado} onClick={() => { clique(); aoFechar() }}>Voltar</button>
    {jogador && (pergunta ? <div className="ficha-certeza" role="group" aria-label="Confirmar">
      <p role="alert">{pergunta === 'sair' ? 'Parte do jogo ainda não chegou ao servidor. Se sair agora, essa parte se perde.' : 'Apagar a conta, as partidas, as gavetas, os finais e o histórico? Não tem segunda via.'}</p>
      <div className="par">
        <button className="btn btn-papel" autoFocus disabled={ocupado} onClick={() => { clique(); setPergunta(null) }}>Deixa quieto</button>
        <button className="btn btn-perigo" disabled={ocupado} onClick={() => void (pergunta === 'sair' ? fazer(() => sair(true), null) : fazer(apagarConta, null))}>{ocupado ? 'Um instante…' : pergunta === 'sair' ? 'Sair mesmo assim' : 'Apagar tudo'}</button>
      </div>
    </div> : <div className="par">
      <button className="btn btn-papel" disabled={ocupado} onClick={() => void fazer(() => sair(), 'sair')}>{ocupado ? 'Saindo…' : 'Sair da conta'}</button>
      {situacao !== 'vencida' && <button className="btn btn-papel" disabled={ocupado} onClick={() => { clique(); setPergunta('apagar') }}>Apagar conta e dados</button>}
    </div>)}
  </Dialogo>
}

function Linha({ c }: { c: Corrida }) {
  const f = FINAIS.find(x => x.id === c.final)
  return <li>
    <span className="ficha-icone" aria-hidden="true">{f?.icone ?? '📄'}</span>
    <div><b>{f?.nome ?? 'Final arquivado'}</b><small>{dataHora(c.em)}</small>
      <small>{typeof c.conta?.dias === 'number' && `${c.conta.dias} ${c.conta.dias === 1 ? 'dia' : 'dias'} · `}{duracao(c.playSeconds)} · combo {inteiro(c.bestCombo)} · {inteiro(c.melhorias)} {c.melhorias === 1 ? 'melhoria' : 'melhorias'}</small></div>
  </li>
}
