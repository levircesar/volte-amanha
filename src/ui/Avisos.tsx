import { useEffect, useState } from 'react'
import { CHEFES, ehSexta, actions, fmt, useGame } from '../game/engine.ts'
import { on } from '../game/bus.ts'
import { manhaDoDia } from '../content/expediente.ts'
import type { EventKind } from '../game/types.ts'

const TITULO: Record<EventKind, string> = {
  sexta: 'Deu 16h59!',
  sistema: 'O sistema caiu! Bata no monitor!',
  caramelo: 'Caramelo entrou na repartição! Faça carinho!',
  furafila: 'Olha o fura-fila! Clique nele!',
  ventania: 'Ligaram o ventilador! Pegue os papéis!',
  telefone: 'Telefone! Atenda quando tocar!',
}
const FIM_EVENTO: Record<Exclude<EventKind, 'sexta'>, [ganhou: string, perdeu: string]> = {
  sistema: ['O sistema voltou! Técnica homologada.', 'O sistema voltou sozinho. Ninguém sabe como.'],
  caramelo: ['Caramelo aprovou o atendimento!', 'Caramelo foi fiscalizar outra repartição.'],
  furafila: ['O fura-fila foi para o fim da fila. Do outro prédio.', 'Ele furou. Disse que era só entregar um papel.'],
  ventania: ['Pegou tudo no ar! Três saíram deferidos sozinhos.', 'Os papéis saíram pela janela. Consta como arquivado.'],
  telefone: ['Você transferiu para você mesmo. Resolvido!', 'Desligaram. Era para dizer que o telefone não funciona.'],
}

/** O que cada alvo acertado rende de conversa, na ordem. */
const FALAS: Partial<Record<EventKind, string[]>> = {
  furafila: ['“É só uma informação!”', '“Minha tia está guardando lugar.”', '“Eu já estava aqui ontem.”', '“Preferencial! Tenho pressa.”', '“Sou eu de bigode? Não.”', '“Tá bom, tá bom.”'],
  telefone: ['“Alô? É do ramal 4?”', '“Não é aqui, vou transferir.”', '“O 4 mandou para o 7.”', '“O 7 é aí mesmo.”'],
}
const BOTAO: Partial<Record<EventKind, string>> = { sistema: 'Bater no monitor', caramelo: 'Fazer carinho', furafila: 'Barrar o fura-fila', ventania: 'Pegar um papel', telefone: 'Atender' }
function Evento() {
  const tipo = useGame(s => s.event?.kind), sexta = useGame(s => ehSexta(s.dia))
  const seg = useGame(s => Math.ceil(s.event?.left ?? 0))
  const parte = useGame(s => s.event ? Math.round(s.event.left / s.event.total * 40) / 40 : 0)
  const hits = useGame(s => s.event?.hits ?? 0)
  const need = useGame(s => s.event?.need ?? 0)
  if (!tipo) return null
  return <section className={`papel aviso ev-${tipo}`}>
    <div className="aviso-linha"><strong role="status">{tipo === 'sexta' && sexta ? 'SEXTOU! 16h59!' : TITULO[tipo]}</strong><span className="tempo">{seg} s</span></div>
    {tipo === 'sexta' && <p>Pressa em dobro, ganho triplicado, tinta sem fim.</p>}
    {FALAS[tipo] && <p>{FALAS[tipo]![Math.min(hits, FALAS[tipo]!.length - 1)]}</p>}
    {need > 1 && <p className="pancadas">{Array.from({ length: need }, (_, i) => <i key={i} className={i < hits ? 'foi' : ''} />)}<b>{hits}/{need}</b></p>}
    <div className="barra"><i style={{ transform: `scaleX(${parte})` }} /></div>
    {/* alternativa de teclado ao clique na cena 3D: só aparece com foco */}
    {tipo !== 'sexta' && <button className="btn btn-papel so-foco" onClick={() => actions.hitEvent()}>{BOTAO[tipo]}</button>}
  </section>
}

function BordaSexta() {
  return useGame(s => s.event?.kind === 'sexta') ? <div className="borda-sexta" aria-hidden="true" /> : null
}

function Chefe() {
  const pergunta = useGame(s => s.boss?.question)
  const hp = useGame(s => Math.ceil(s.boss?.hp ?? 0))
  const max = useGame(s => s.boss?.max ?? 1)
  const seg = useGame(s => Math.ceil(s.boss?.left ?? 0))
  const caio = useGame(s => s.stats.bossQuestions < 1), bia = useGame(s => s.stats.bossHelp > 0)
  if (pergunta === undefined) return null
  return <section className="papel aviso chefe">
    <div className="aviso-linha"><strong>Seu Osvaldo e a Perguntinha</strong><small>paciência: {hp}</small><span className={'tempo' + (seg <= 10 ? ' corre' : '')}>{seg} s</span></div>
    <p className="pergunta">“{pergunta}”</p>
    {caio && <small className="ajudantes">🗣️ Caio cortou metade{bia && ' · 💁 Bia está respondendo'}</small>}
    <div className="barra" role="progressbar" aria-label="Paciência do Seu Osvaldo" aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}><i style={{ transform: `scaleX(${hp / max})` }} /></div>
  </section>
}

interface Recado { id: number; texto: string; ganho: number; tom: 'bom' | 'neutro' | 'marco' }
let proximo = 0
function Recados() {
  const [lista, setLista] = useState<Recado[]>([])
  useEffect(() => {
    const relogios = new Set<ReturnType<typeof setTimeout>>()
    const poe = (texto: string, ganho: number, tom: Recado['tom'], ms = 3600) => {
      const id = ++proximo
      const unico = !!useGame.getState().boss || !!useGame.getState().event
      // no máximo dois na tela, um por assunto; com chefão ou evento, só um
      setLista(l => [...(unico ? [] : l.filter(r => r.tom !== tom).slice(-1)), { id, texto, ganho, tom }])
      const t = setTimeout(() => { relogios.delete(t); setLista(l => l.filter(r => r.id !== id)) }, ms)
      relogios.add(t)
    }
    const fora = [
      on('eventEnd', e => { if (e.kind !== 'sexta') poe(FIM_EVENTO[e.kind][e.won ? 0 : 1], e.gain, e.won ? 'bom' : 'neutro') }), // depois das 16h59 vem o fechamento
      on('diaNovo', d => poe(`Dia ${d}. ${manhaDoDia(d)}`, 0, 'neutro', 4200)),
      on('chegou', c => poe(`${c.upgrade.icon} ${c.upgrade.name}${c.mais ? ` e mais ${c.mais}` : c.upgrade.special ? `: ${c.upgrade.special.toLowerCase()}!` : ''}`, 0, 'bom', c.upgrade.special ? 4200 : 2400)),
      on('milestone', m => poe(m.text, 0, 'marco', 3400)),
      on('bossEnd', b => b.won
        ? poe(useGame.getState().chefes >= CHEFES.length ? 'Seu Osvaldo assinou! O Decreto: Fila Proibida está liberado na árvore.' : 'Seu Osvaldo ficou sem perguntas! Só vai se despedir e a fila anda.', b.gain, 'bom', 5500)
        : poe('Seu Osvaldo lembrou de mais uma coisa e voltou para o fim da fila. Até já!', 0, 'neutro', 5500)),
    ]
    return () => { fora.forEach(f => f()); relogios.forEach(t => clearTimeout(t)) }
  }, [])
  return <div className="recados" role="status">
    {lista.map(r => <p key={r.id} className={`papel recado ${r.tom}`}>{r.texto}{r.ganho > 0 && <b> +{fmt(r.ganho)} 🥟</b>}</p>)}
  </div>
}

export default function Avisos() {
  return <>
    <BordaSexta />
    <div className="avisos"><Chefe /><Evento /><Recados /></div>
  </>
}
