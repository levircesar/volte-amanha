import { useEffect, useState } from 'react'
import { actions, TOTAL_QUEUE, useGame } from '../game/engine.ts'
import { jogarAnonimo, limparErro, temLogin, useConta } from '../conta/index.ts'
import Ajuda from './ajuda/index.tsx'
import Album from './Album.tsx'
import Conflito from './Conflito.tsx'
import Entrar, { BotaoGoogle } from './Entrar.tsx'
import Ficha from './Ficha.tsx'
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

type Tela = 'ajuda' | 'novo' | 'carregar' | 'ficha'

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

/** Onde a partida está guardada, e se já chegou lá. */
function Guardado() {
  const jogador = useConta(s => s.jogador), situacao = useConta(s => s.situacao)
  if (!guarda) return <p className="salvo sem"><b>Este navegador não deixa salvar.</b> Se fechar a aba, a partida se perde.</p>
  if (!jogador) return <div className="salvo">
    <p><b>O jogo se salva sozinho</b> neste navegador. Saia quando quiser e volte por aqui. (Aba anônima não guarda.)</p>
    {temLogin && <BotaoGoogle />}
  </div>
  if (situacao === 'vencida') return <div className="salvo sem">
    <p><b>Sua entrada venceu.</b> O jogo segue guardado neste aparelho. Entre de novo para enviar à conta de {jogador.nome}.</p>
    <BotaoGoogle texto="Entrar de novo" />
  </div>
  return <p className="salvo" role="status"><b>Conta de {jogador.nome}.</b> {situacao === 'buscando' ? 'Buscando sua ficha…' : situacao === 'enviando' ? 'Enviando a partida…' : situacao === 'offline' ? 'Sem contato com o servidor. Guardado aqui, envia quando a internet voltar.' : 'Tudo salvo no servidor.'}</p>
}

/** Hub: continuar, começar, aprender, som e o álbum de finais. */
export default function Titulo() {
  const emAndamento = useGame(temPartida)
  const buscando = useConta(s => s.situacao === 'buscando'), conflito = useConta(s => s.conflito), erro = useConta(s => s.erro)
  const convite = useConta(s => temLogin && !s.jogador && !s.escolheu)
  const [tela, setTela] = useState<Tela | null>(null)
  // um diálogo por vez: a escolha de partida passa na frente de tudo
  const aberta = conflito ? 'conflito' : convite ? 'entrar' : tela
  const abrir = (t: Tela) => { clique(); setTela(t) }
  return <>
    <AvisoSom />
    <main className="titulo" inert={aberta !== null}>
      <div className="hub">
        <div className="papel titulo-folha">
          <i className="furos" aria-hidden="true" />
          <p className="cabecalho">Repartição Geral de Tudo · Guichê 1 (o único)</p>
          <h1 className="logo"><span>Volte</span> <span>Amanhã</span></h1>
          {emAndamento ? <Partida /> : <p className="premissa">Um funcionário, um carimbo e uma fila de 1.000.000 de pessoas. O funcionário é você.</p>}
          <button className="btn btn-carimbo btn-grande" disabled={buscando} onClick={() => { clique(); if (emAndamento) actions.start(); else actions.comecar() }}>{buscando ? 'Buscando sua ficha…' : emAndamento ? 'Continuar' : 'Assumir o cargo'}</button>
          <div className="linha-botoes">
            <button className="btn btn-papel" onClick={() => abrir('ajuda')}>Como jogar</button>
            <button className="btn btn-papel" onClick={() => abrir('ficha')}>Minha ficha</button>
            <BotaoSom />
            {temSalvos() && <button className="btn btn-papel" disabled={buscando} onClick={() => abrir('carregar')}>Carregar jogo</button>}
            {emAndamento && <button className="btn btn-papel" disabled={buscando} onClick={() => abrir('novo')}>Novo jogo</button>}
          </div>
          <Guardado />
          {erro && !convite && <div className="salvo sem salvo-erro"><p role="alert">{erro}</p><button className="btn btn-papel" onClick={() => { clique(); limparErro() }}>Entendi</button></div>}
        </div>
        <Album />
      </div>
    </main>
    {conflito && <Conflito caso={conflito} />}
    {aberta === 'entrar' && <Entrar />}
    {aberta === 'ficha' && <Ficha aoFechar={() => { setTela(null); if (!useConta.getState().jogador) jogarAnonimo(false) }} />}
    {aberta === 'ajuda' && <Ajuda aoFechar={() => setTela(null)} />}
    {aberta === 'carregar' && <Salvos modo="carregar" aoFechar={() => setTela(null)} />}
    {aberta === 'novo' && <Recomecar aoFechar={() => setTela(null)} />}
  </>
}
