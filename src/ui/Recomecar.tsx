import { actions } from '../game/engine.ts'
import Dialogo from './Dialogo.tsx'
import { clique } from './util.ts'

/** Confirmação de jogo novo quando já existe partida salva. */
export default function Recomecar({ aoFechar }: { aoFechar: () => void }) {
  return <Dialogo titulo="Começar um jogo novo?" classe="certeza" aoFechar={aoFechar}>
    <h2>Rasgar tudo?</h2>
    <p>A partida do “Continuar” será apagada: fila, vales-coxinha e melhorias. Não tem segunda via.</p>
    <p className="nota">Suas gavetas salvas e os finais vistos continuam guardados.</p>
    <div className="linha-botoes">
      <button className="btn btn-papel" onClick={() => { clique(); aoFechar() }}>Deixa quieto</button>
      <button className="btn btn-perigo" onClick={() => { clique(); actions.reset(); actions.comecar() }}>Rasgar e recomeçar</button>
    </div>
  </Dialogo>
}
