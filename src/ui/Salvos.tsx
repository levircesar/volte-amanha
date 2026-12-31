import { useState } from 'react'
import { apagarSalvo, carregarDe, listarSalvos, salvarEm, TOTAL_QUEUE, useGame, type Salvo } from '../game/engine.ts'
import Dialogo from './Dialogo.tsx'
import { usePausa } from './pausa.ts'
import { useConta } from '../conta/index.ts'
import { clique, dataHora, duracao, inteiro, temPartida } from './util.ts'

export const temSalvos = () => listarSalvos().some(Boolean)

/** As gavetas de salvamento manual. Na pausa, salva ou carrega; no hub, carrega ou apaga. */
export default function Salvos({ modo, aoFechar }: { modo: 'salvar' | 'carregar'; aoFechar: () => void }) {
  const [lista, setLista] = useState(listarSalvos)
  const [pergunta, setPergunta] = useState<{ n: number; o: 'salvar' | 'carregar' | 'apagar' } | null>(null)
  const [carimbada, setCarimbada] = useState(0)
  const [erro, setErro] = useState('')
  const emJogo = useGame(temPartida)
  const naConta = useConta(s => !!s.jogador)
  const salvar = modo === 'salvar'

  const fazer = (n: number, o: 'salvar' | 'carregar' | 'apagar') => {
    clique(); setPergunta(null); setErro('')
    if (o === 'salvar') { if (salvarEm(n)) setCarimbada(n); else setErro('Não deu para salvar: o navegador recusou ou está sem espaço.') }
    else if (o === 'apagar') apagarSalvo(n)
    else { if (carregarDe(n)) { usePausa.setState({ aberta: false }); return } setErro('Essa gaveta não abriu. O salvamento pode ter sido apagado.') }
    setLista(listarSalvos())
  }
  const pedir = (n: number, o: 'salvar' | 'carregar' | 'apagar', confirma: boolean) => { if (!confirma) { fazer(n, o); return } clique(); setCarimbada(0); setPergunta({ n, o }) }
  const PERGUNTA = { salvar: 'Trocar o que está nesta gaveta pela partida de agora?', carregar: 'A partida de agora será trocada por esta. Carregar?', apagar: 'Apagar esta gaveta de vez?' }
  const SIM = { salvar: 'Trocar', carregar: 'Carregar', apagar: 'Apagar' }

  return <Dialogo titulo={salvar ? 'Salvar jogo' : 'Carregar jogo'} classe="salvos" aoFechar={aoFechar}>
    <h2>{salvar ? 'Salvar jogo' : 'Carregar jogo'}</h2>
    <p className="nota">{salvar ? <>Salve antes do fim para ver outros finais. {naConta ? 'As gavetas vão para a sua conta e abrem em qualquer aparelho.' : 'As gavetas ficam neste navegador, mesmo depois de fechar.'}</> : 'Escolha de onde continuar. A gaveta segue guardada.'}</p>
    <ol className="gavetas">{lista.map((s, i) => {
      const n = i + 1; if (!s && !salvar) return null
      return <li key={n} className={'gaveta' + (s ? '' : ' vazia')}>
        <div className="gaveta-info"><b>Gaveta {n}</b>{s ? <Resumo s={s} /> : <small>Vazia</small>}</div>
        {pergunta?.n === n ? <div className="gaveta-certeza" role="group" aria-label={`Confirmar, gaveta ${n}`}>
          <p role="alert">{PERGUNTA[pergunta.o]}</p>
          <button className="btn btn-papel" autoFocus onClick={() => { clique(); setPergunta(null) }}>Não</button>
          <button className={'btn ' + (pergunta.o === 'carregar' ? 'btn-carimbo' : 'btn-perigo')} onClick={() => fazer(n, pergunta.o)}>{SIM[pergunta.o]}</button>
        </div> : <div className="gaveta-acoes">
          {salvar ? <button className="btn btn-papel" aria-label={`Salvar na gaveta ${n}`} onClick={() => pedir(n, 'salvar', !!s)}>Salvar aqui</button> : s && <>
            <button className="btn btn-papel" aria-label={`Apagar a gaveta ${n}`} onClick={() => pedir(n, 'apagar', true)}>Apagar</button>
            <button className="btn btn-carimbo" aria-label={`Carregar a gaveta ${n}`} onClick={() => pedir(n, 'carregar', emJogo)}>Carregar</button>
          </>}
        </div>}
        {carimbada === n && <span className="gaveta-salvo" role="status">Salvo!</span>}
      </li>
    })}</ol>
    {!salvar && !lista.some(Boolean) && <p>Nenhuma gaveta ocupada.</p>}
    {erro && <p className="salvo sem" role="alert">{erro}</p>}
    <button className="btn btn-papel" onClick={() => { clique(); aoFechar() }}>Voltar</button>
  </Dialogo>
}
function Resumo({ s }: { s: Salvo }) {
  return <><small>{dataHora(s.em)}</small><span><b>{inteiro(TOTAL_QUEUE - s.served)}</b> na fila</span><small>{duracao(s.playSeconds)} de serviço · {s.melhorias} {s.melhorias === 1 ? 'melhoria' : 'melhorias'}</small></>
}
