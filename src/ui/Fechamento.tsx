import { useMemo, type CSSProperties } from 'react'
import { duracaoFecho, ehSexta, fmt, typicalGain, PREMIO_DIA, useGame } from '../game/engine.ts'
import { DESPEDIDAS, DESPEDIDA_GERAL } from '../content/expediente.ts'

let ultima = ''
/** 17h: quem estava no guichê se despede, o carimbo azul bate na folha de ponto e o calendário vira.
 *  Não tem botão: clicar em qualquer lugar pula, e quem está segurando só espera. O vermelho gigante continua sendo do final. */
export default function Fechamento() {
  const dia = useGame(s => s.dia), doc = useGame(s => s.doc)
  const fala = useMemo(() => {
    const todas = [...(DESPEDIDAS[doc.visitor.id] ?? []), ...DESPEDIDA_GERAL].filter(f => f !== ultima)
    return ultima = todas[Math.floor(Math.random() * todas.length)]!
  }, [dia]) // uma por dia, mesmo que a tela redesenhe
  const ganho = useMemo(() => { const s = useGame.getState(); return Math.ceil(typicalGain(s) * PREMIO_DIA * s.stats.dayPay) }, [dia])
  return <div className="fecho" style={{ '--k': duracaoFecho(dia) / 4.5 } as CSSProperties}>
    <p className="fecho-fala papel"><b>{doc.visitor.name}</b>{fala}</p>
    <div className="fecho-ponto papel">
      <small>Folha de ponto</small>
      <strong className="fecho-carimbo">Volte amanhã<i>Dia {dia}</i></strong>
      <span className="fecho-premio">Dia fechado: <b>+{fmt(ganho)} 🥟</b></span>
      <div className="fecho-dia" role="status"><span aria-hidden="true">{ehSexta(dia) ? 'Sextou' : 'Dia'}<b>{dia}</b></span><span>Dia <b>{dia + 1}</b></span></div>
    </div>
  </div>
}
