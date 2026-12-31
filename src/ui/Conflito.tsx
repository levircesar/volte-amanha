import { resolver, type Conflito as Caso } from '../conta/index.ts'
import { TOTAL_QUEUE, type Salvo } from '../game/engine.ts'
import Dialogo from './Dialogo.tsx'
import { clique, dataHora, duracao, inteiro } from './util.ts'

const nada = () => {}

function Lado({ nome, s, botao, escolher }: { nome: string; s: Salvo; botao: string; escolher: () => void }) {
  return <section className="lado" aria-label={nome}>
    <h3>{nome}</h3>
    <p><b>{inteiro(TOTAL_QUEUE - s.served)}</b> na fila</p>
    <small>{duracao(s.playSeconds)} de serviço</small>
    <small>{s.melhorias} {s.melhorias === 1 ? 'melhoria' : 'melhorias'}</small>
    <small>{dataHora(s.em)}</small>
    <button className="btn btn-carimbo" onClick={() => { clique(); escolher() }}>{botao}</button>
  </section>
}

/** Duas partidas para um "Continuar" só. Não fecha sem resposta: qualquer padrão jogaria uma delas fora. */
export default function Conflito({ caso }: { caso: Caso }) {
  const anonimo = caso.origem === 'anonimo', aqui = anonimo ? 'Deste navegador' : 'Deste aparelho'
  return <Dialogo titulo="Qual partida continuar?" classe="conflito" aoFechar={nada}>
    <h2>Duas vias, uma vaga</h2>
    <p>Há duas partidas diferentes. Com qual você quer continuar?</p>
    <div className="lados">
      <Lado nome={aqui} s={caso.aqui} botao="Usar esta" escolher={() => resolver('aqui')} />
      <Lado nome="Da conta" s={caso.conta} botao="Usar a da conta" escolher={() => resolver('conta')} />
    </div>
    <p className="nota"><b>{aqui}:</b> substitui a partida da conta, sem volta.<br /><b>Da conta:</b> {anonimo ? 'a deste navegador fica guardada para quando você sair da conta.' : 'a deste aparelho é descartada, sem volta.'}</p>
  </Dialogo>
}
