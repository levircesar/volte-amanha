import { useEffect, useState } from 'react'
import { actions, TOTAL_QUEUE, useGame } from '../game/engine.ts'
import Ajuda from './ajuda/index.tsx'
import Album from './Album.tsx'
import Recomecar from './Recomecar.tsx'
import { BotaoSom } from './Som.tsx'
import Salvos, { temSalvos } from './Salvos.tsx'
import { clique, duracao, guarda, inteiro, porcento, temPartida } from './util.ts'

function Partida() {
  const served = useGame(s => s.served), tempo = useGame(s => s.playSeconds)
  const melhorias = useGame(s => Object.keys(s.levels).length)
  return <section className="partida" aria-label="Partida salva">
    <div className="barra" role="progressbar" aria-label="Fila atendida" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(served / TOTAL_QUEUE * 100)}><i style={{ transform: `scaleX(${served / TOTAL_QUEUE})` }} /></div>
    <dl>
      <div><dt>Ainda na fila</dt><dd>{inteiro(TOTAL_QUEUE - served)}</dd></div>
      <div><dt>Concluído</dt><dd>{porcento(served)}</dd></div>
      <div><dt>Tempo de serviço</dt><dd>{duracao(tempo)}</dd></div>
      <div><dt>Melhorias</dt><dd>{inteiro(melhorias)}</dd></div>
    </dl>
  </section>
}

/** O navegador só libera som depois do primeiro clique ou tecla: avisa em vez de parecer mudo. */
function AvisoSom() {
  const mudo = useGame(s => s.muted)
  const [liberado, setLiberado] = useState(() => !!navigator.userActivation?.hasBeenActive)
  useEffect(() => {
    if (liberado) return
    const ok = () => setLiberado(true)
    addEventListener('pointerdown', ok); addEventListener('keydown', ok)
    return () => { removeEventListener('pointerdown', ok); removeEventListener('keydown', ok) }
  }, [liberado])
  return mudo || liberado ? null : <p className="aviso-som">🎵 Clique em qualquer lugar para ligar a música</p>
}

/** Hub: continuar, começar, aprender, som e o álbum de finais. */
export default function Titulo() {
  const emAndamento = useGame(temPartida)
  const [tela, setTela] = useState<'ajuda' | 'novo' | 'carregar' | null>(null)
  const abrir = (t: 'ajuda' | 'novo' | 'carregar') => { clique(); setTela(t) }
  return <>
    <AvisoSom />
    <main className="titulo" inert={tela !== null}>
      <div className="hub">
        <div className="papel titulo-folha">
          <i className="furos" aria-hidden="true" />
          <p className="cabecalho">Repartição Geral de Tudo · Guichê 1 (o único)</p>
          <h1 className="logo"><span>Volte</span> <span>Amanhã</span></h1>
          {emAndamento ? <Partida /> : <p className="premissa">Um funcionário, um carimbo e uma fila de 1.000.000 de pessoas. O funcionário é você.</p>}
          <button className="btn btn-carimbo btn-grande" onClick={() => { clique(); if (emAndamento) actions.start(); else actions.comecar() }}>{emAndamento ? 'Continuar' : 'Assumir o cargo'}</button>
          <div className="linha-botoes">
            <button className="btn btn-papel" onClick={() => abrir('ajuda')}>Como jogar</button>
            <BotaoSom />
            {temSalvos() && <button className="btn btn-papel" onClick={() => abrir('carregar')}>Carregar jogo</button>}
            {emAndamento && <button className="btn btn-papel" onClick={() => abrir('novo')}>Novo jogo</button>}
          </div>
          <p className="salvo">{guarda ? <><b>O jogo se salva sozinho</b> neste navegador. Saia quando quiser e volte por aqui. (Aba anônima não guarda.)</> : <><b>Este navegador não deixa salvar.</b> Se fechar a aba, a partida se perde.</>}</p>
        </div>
        <Album />
      </div>
    </main>
    {tela === 'ajuda' && <Ajuda aoFechar={() => setTela(null)} />}
    {tela === 'carregar' && <Salvos modo="carregar" aoFechar={() => setTela(null)} />}
    {tela === 'novo' && <Recomecar aoFechar={() => setTela(null)} />}
  </>
}
