import type { CSSProperties } from 'react'
import { fmt, useGame } from '../game/engine.ts'
import { duracao, inteiro } from './util.ts'

const parte = (n: number, t: number) => t > 0 ? Math.round(n / t * 100) : 0

/** Os números da partida. Aparece no fim, depois da cena, e na pausa. */
export function Relatorio() {
  // foto do momento: na pausa e no fim o jogo está parado
  const { conta: c, served, stamps, bestCombo, earned, playSeconds, levels, chefes, dia } = useGame.getState()
  const linhas: [string, string][] = [
    ['Dias de expediente', inteiro(dia)],
    ['Tempo de serviço', duracao(playSeconds)],
    ['Senhas chamadas', inteiro(served)],
    ['Cliques', inteiro(c.cliques)],
    ['Carimbadas', inteiro(stamps)],
    ['Folhas carimbadas', inteiro(c.folhas)],
    ['No verde', `${parte(c.verdes, stamps)}%`],
    ['Críticos', inteiro(c.criticos)],
    ['Melhor combo', inteiro(bestCombo)],
    ['Maior leva de uma vez', inteiro(c.maiorLeva)],
    ['Coxinhas ganhas', fmt(earned)],
    ['Melhorias', inteiro(Object.values(levels).reduce((t, n) => t + n, 0))],
    ['Tinta reposta', `${inteiro(c.tintas)}×`],
    ['Maços de papel', inteiro(c.macos)],
    ['Visitas do Seu Osvaldo', inteiro(chefes)],
    ['Pancadas no monitor', inteiro(c.pancadas)],
    ['Carinhos no Caramelo', inteiro(c.carinhos)],
  ]
  const total = c.folhas + c.equipe + c.poderes
  const quem = [['Você', c.folhas, 'var(--vermelho)'], ['Equipe', c.equipe, 'var(--verde-esc)'], ['Poderes', c.poderes, 'var(--azul)']] as const
  return <section className="relatorio" aria-label="Relatório de produtividade">
    <h3>Relatório de produtividade</h3>
    <dl>{linhas.map(([nome, valor], i) => <div key={nome} style={{ '--i': i } as CSSProperties}><dt>{nome}</dt><dd>{valor}</dd></div>)}</dl>
    {total > 0 && <>
      <p className="relatorio-quem">Quem esvaziou a fila</p>
      <div className="relatorio-barra" aria-hidden="true">{quem.map(([n, v, cor]) => <i key={n} style={{ flexGrow: v, background: cor }} />)}</div>
      <p className="relatorio-legenda">{quem.map(([n, v, cor]) => <span key={n}><i style={{ background: cor }} aria-hidden="true" />{n} <b>{parte(v, total)}%</b></span>)}</p>
    </>}
    {c.parcial && <p className="nota">Esta partida começou antes de o jogo contar: cliques, folhas e afins são só do trecho mais novo.</p>}
  </section>
}
