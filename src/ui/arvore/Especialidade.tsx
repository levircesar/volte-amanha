import { memo, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import type { Branch } from '../../game/types.ts'
import { actions, podeTrocarFoco, ramosCompletos, useGame } from '../../game/engine.ts'
import { FAIXAS, RAMOS, descontoRamo, type Levels } from './base.ts'

const comprou = (levels: Levels) => Object.keys(levels).some(k => k !== 'raiz')

/** Um botão no topo de cada coluna: qual ramo é a especialidade e para qual dá para trocar. */
export const Especialidade = memo(function Especialidade({ levels }: { levels: Levels }) {
  const foco = useGame(s => s.foco), livre = useGame(podeTrocarFoco), dia1 = useGame(s => s.dia <= 1)
  const [certeza, setCerteza] = useState<Branch | null>(null)
  useEffect(() => { setCerteza(null) }, [foco])
  if (!levels.raiz) return null
  const prontos = ramosCompletos(levels)
  const escolher = (b: Branch) => (e: MouseEvent) => {
    e.stopPropagation()
    if (foco && !dia1 && certeza !== b) { setCerteza(b); return } // a troca do dia é uma só: pede certeza
    actions.especializar(b)
  }
  return <>{FAIXAS.map(({ b, x, l, y0 }) => {
    const onde = { left: x - l / 2 + 14, width: l - 28, top: y0 + (b === 'fila' ? 150 : 112), '--ramo': RAMOS[b].cor } as CSSProperties, menos = descontoRamo(b, levels)
    if (foco === b) return <p key={b} className="arv-foco arv-foco-meu" style={onde}>🎓 {prontos.includes(b) ? 'Formado' : `Especialista −${menos}%`}</p>
    if (!livre || prontos.includes(b)) return null
    return <button type="button" key={b} className="arv-foco" style={onde} aria-label={`Virar especialista em ${RAMOS[b].nome}: melhorias ${menos}% mais baratas`} onClick={escolher(b)}>{certeza === b ? 'Trocar mesmo?' : `🎓 Focar aqui −${menos}%`}</button>
  })}</>
})

/** A regra em uma frase, que muda com o momento: convite, diploma ou lembrete. */
export function FraseEspecialidade({ levels }: { levels: Levels }) {
  const foco = useGame(s => s.foco), livre = useGame(podeTrocarFoco), dia1 = useGame(s => s.dia <= 1)
  const [novo, setNovo] = useState(false), antes = useRef(foco)
  useEffect(() => {
    if (foco === antes.current) return
    antes.current = foco; setNovo(true); const t = setTimeout(() => setNovo(false), 7000); return () => clearTimeout(t)
  }, [foco])
  const nome = foco && RAMOS[foco].nome
  if (levels.raiz && !foco) return <p className="arv-regra arv-convite" role="status"><b>🎓 Escolha sua especialidade</b>{comprou(levels) ? 'Toque em “Focar aqui” no ramo que você quer seguir. Ele fica mais barato.' : 'O ramo da sua próxima melhoria fica mais barato. Dá para trocar depois.'}</p>
  if (novo) return <p className="arv-regra arv-convite" role="status"><b>🎓 Especialista em {nome}!</b>O diploma chega em 11 anos. O desconto, agora{dia1 ? '; hoje dá para trocar à vontade.' : '.'}</p>
  return <p className="arv-regra">{foco && !ramosCompletos(levels).includes(foco) ? <>🎓 Cada compra em <b>{nome}</b> barateia a próxima{livre ? '' : '. Trocar de ramo, só amanhã'}.</> : 'Um ramo inteiro no máximo muda o final.'}</p>
}
