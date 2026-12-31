import type { CSSProperties } from 'react'
import { BASE_STATS, useGame } from '../../game/engine.ts'
import { FINAIS } from '../../content/finais.ts'
import { FILA_CHEIA, N_CARREIRAS, type PaginaId } from '../../content/ajuda.ts'
import { inteiro, num } from '../util.ts'

const CORES = ['#24469c', '#2f6b4f', '#a81f19', '#7a3b8f', '#855600', '#1f5f73', '#6b3f1d']
const serie = (n: number) => Array.from({ length: n }, (_, i) => i)

function Medidor({ icone, nome, max, cor }: { icone: string; nome: string; max: number; cor: string }) {
  return <div className="aj-medidor" style={{ '--c': cor } as CSSProperties}><span>{icone}</span><div><small>{nome}</small><div className="aj-tubo"><i /></div></div><b>{num(max)}</b></div>
}
function Finais() {
  const vistos = useGame(s => s.finais)
  return <>
    <div className="aj-finais" aria-hidden="true">{FINAIS.map(f => { const v = vistos.includes(f.id); return <span key={f.id} className={v ? 'visto' : ''}>{v ? f.icone : '?'}</span> })}</div>
    <p className="aj-legenda">Você viu {vistos.length} de {FINAIS.length}.</p>
  </>
}

/** Um desenho por página, só com CSS e emoji. Tudo o que é desenhado também está escrito nos itens. */
export default function Figura({ id }: { id: PaginaId }) {
  if (id === 'finais') return <div className="aj-figura"><Finais /></div>
  if (id === 'controles') return null
  return <div className={`aj-figura aj-f-${id}`} aria-hidden="true">
    {id === 'objetivo' && <>
      <div className="aj-pessoas">{serie(7).map(i => <i key={i} style={{ '--c': CORES[i], '--i': i } as CSSProperties} />)}</div>
      <p className="aj-conta"><s>{inteiro(FILA_CHEIA)}</s> <span>→</span> <b>0</b></p>
    </>}
    {id === 'verde' && <>
      <div className="aj-subida" style={{ '--w': `${BASE_STATS.perfectWindow * 100}%` } as CSSProperties}><u /><i /></div>
      <div className="aj-pontas"><span>o braço sobe</span><b>verde: {num(BASE_STATS.perfectBonus)}×</b></div>
    </>}
    {id === 'insumos' && <><Medidor icone="🖋️" nome="Tinta" max={BASE_STATS.inkMax} cor="#d8322a" /><Medidor icone="📄" nome="Papel" max={BASE_STATS.paperMax} cor="#24469c" /></>}
    {id === 'equipe' && <div className="aj-fluxo"><span>👆<small>você</small></span><b>→</b><span>👥<small>equipe</small></span><b>+</b><span>⚡<small>poderes</small></span><b>→</b><span>🚶<small>fila anda</small></span></div>}
    {id === 'melhorias' && <div className="aj-carreiras">{serie(N_CARREIRAS).map(i => <span key={i} className={i ? 'fora' : ''}>{i ? '🔒' : '👑'}<small>{i ? 'fechada' : 'escolhida'}</small></span>)}</div>}
    {id === 'eventos' && <div className="aj-relogio"><small>todo dia</small><b>16:59</b></div>}
    {id === 'salvar' && <div className="aj-pasta"><b>Arquivado</b></div>}
  </div>
}
