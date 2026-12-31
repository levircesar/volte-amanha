import { useState } from 'react'
import { useGame } from '../game/engine.ts'
import Ajuda from './ajuda/index.tsx'
import Dialogo from './Dialogo.tsx'
import Salvos, { temSalvos } from './Salvos.tsx'
import { Relatorio } from './Relatorio.tsx'
import { BotaoSom } from './Som.tsx'
import { retomar, sairParaInicio } from './pausa.ts'
import { useConta } from '../conta/index.ts'
import { clique, duracao, guarda, porcento } from './util.ts'

export default function Pausa() {
  const [tela, setTela] = useState<'ajuda' | 'numeros' | 'salvar' | 'carregar' | null>(null)
  const served = useGame(s => s.served), tempo = useGame(s => Math.floor(s.playSeconds))
  const naConta = useConta(s => !!s.jogador)
  const abrir = (t: 'ajuda' | 'numeros' | 'salvar' | 'carregar') => { clique(); setTela(t) }, voltar = () => setTela(null)
  if (tela === 'ajuda') return <Ajuda aoFechar={voltar} />
  if (tela === 'numeros') return <Dialogo titulo="Estatísticas" classe="numeros" aoFechar={voltar}><Relatorio /><button className="btn btn-carimbo" onClick={() => { clique(); voltar() }}>Voltar</button></Dialogo>
  if (tela) return <Salvos modo={tela} aoFechar={voltar} />
  return <Dialogo titulo="Pausa" classe="pausa" aoFechar={retomar}>
    <h2>Pausa regulamentar</h2>
    <p className="nota">{porcento(served)} da fila atendida em {duracao(tempo)} de serviço.</p>
    <button className="btn btn-carimbo btn-grande" onClick={retomar}>Continuar</button>
    {guarda && <div className="par">
      <button className="btn btn-salvar" onClick={() => abrir('salvar')}><span aria-hidden="true">💾</span> Salvar jogo</button>
      {temSalvos() && <button className="btn btn-papel" onClick={() => abrir('carregar')}>Carregar jogo</button>}
    </div>}
    <div className="par">
      <button className="btn btn-papel" onClick={() => abrir('ajuda')}>Como jogar</button>
      <button className="btn btn-papel" onClick={() => abrir('numeros')}>Estatísticas</button>
      <BotaoSom />
    </div>
    <button className="btn btn-papel" onClick={() => { clique(); sairParaInicio() }}>Salvar e sair para o início</button>
    <p className={guarda ? 'salvo' : 'salvo sem'}>{guarda ? <><b>Também salva sozinho</b> {naConta ? 'neste aparelho, e envia para a sua conta' : 'a cada 5 segundos, neste navegador'}. É o “Continuar” da tela inicial.</> : <><b>Este navegador não deixa salvar.</b> Se fechar a aba, a partida se perde.</>}</p>
  </Dialogo>
}
