import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { EventKind } from '../../game/types.ts'
import { TOTAL_QUEUE, ehSexta, filaTravada, live, useGame } from '../../game/engine.ts'
import { on } from '../../game/bus.ts'
import { criarSala } from './sala.ts'
import { criarMultidao } from './multidao.ts'
import { criarFrente } from './frente.ts'
import { aprox } from './geo.ts'

/** Quantos lugares a fila recua enquanto o chefão ocupa o guichê. */
const RECUO_CHEFE = 3.4

const NO_EVENTO: Record<EventKind, string> = { sexta: '16:59', sistema: 'SEM SISTEMA', caramelo: 'AU!', furafila: 'FURARAM!', ventania: 'VENTANIA', telefone: 'ATENDE!' }
/** O painel chama a senha de quem está no guichê. Quando acontece algo fora da rotina, comenta. */
const letreiro = (s: ReturnType<typeof useGame.getState>, senha: number) => s.abertura ? 'BEM-VINDO' : s.ended || s.served >= TOTAL_QUEUE * 0.99 ? 'FALTA 1' : filaTravada(s) ? 'TRAVOU' : s.fechando ? 'FECHADO' : s.event?.kind === 'sexta' && ehSexta(s.dia) ? 'SEXTOU!' : s.event ? NO_EVENTO[s.event.kind] : senha.toLocaleString('pt-BR')

function criarCena() {
  const s = useGame.getState()
  return { sala: criarSala(), multidao: criarMultidao(live.senha), frente: criarFrente(live.senha), calma: window.matchMedia('(prefers-reduced-motion: reduce)'), t: 0, /** número no painel e a pessoa a quem ele pertence */ numero: s.served + 1, dono: live.senha, abre: filaTravada(s) ? 1 : 0, ocupado: filaTravada(s) }
}

export default function Fila() {
  const raiz = useRef<Group>(null), cena = useRef<ReturnType<typeof criarCena> | null>(null)

  useEffect(() => {
    const c = cena.current = criarCena(), grupo = raiz.current!, partes = [c.sala, c.multidao, c.frente]
    for (const p of partes) grupo.add(p.objeto)
    const vestir = () => { const l = useGame.getState().levels; c.multidao.vestir(l); c.frente.vestir(l) }
    vestir()
    const fins = [
      useGame.subscribe((s, a) => { if (s.levels !== a.levels) vestir() }),
      on('impact', e => {
        const ocupado = filaTravada()
        c.frente.carimbar(e.quality, ocupado); c.sala.piscar(); c.multidao.pulo()
        if (e.total > 1) c.multidao.fugir('atendido', Math.min(8, Math.ceil(Math.log2(e.total)))) // o clique leva um monte de gente junto, lá de trás
      }),
      on('newDoc', () => { const o = filaTravada(); c.frente.chegar(live.senha, o); if (!o) c.multidao.chegar(live.senha) }),
      on('poder', p => { if (filaTravada()) return; if (p.id === 'decreto') { c.multidao.onda(); c.frente.onda(); c.multidao.fugir('caixa'); return } if (p.id === 'raio' || p.id === 'gigante') { c.multidao.onda(); c.frente.onda() } if (p.id === 'caixa' || p.id === 'pamonha' || p.id === 'ovni') c.multidao.fugir(p.id); else if (p.id === 'digital' || p.id === 'feriado' || p.id === 'buraco') c.multidao.fugir(p.id === 'buraco' ? 'ovni' : p.id === 'feriado' ? 'pamonha' : 'caixa') }),
      on('milestone', () => { c.multidao.onda(); c.frente.onda() }),
    ]
    return () => { for (const f of fins) f(); cena.current = null; for (const p of partes) { grupo.remove(p.objeto); p.liberar() } }
  }, [])

  useFrame((_, delta) => {
    const c = cena.current; if (!c) return
    const dt = Math.min(delta, 0.05), s = useGame.getState(), chefe = !!s.boss, calmo = c.calma.matches
    c.multidao.objeto.visible = c.frente.objeto.visible = !s.ended // fila zerada
    const abertura = s.abertura ? live.abertura : 99
    c.t += dt
    const ocupado = filaTravada(s)
    if (c.ocupado !== ocupado) {
      c.ocupado = ocupado
      if (!ocupado && live.phase !== 'cooldown') { c.frente.chegar(live.senha, false); c.multidao.chegar(live.senha) } // no cooldown, o próximo newDoc já chama
    }
    c.abre = aprox(c.abre, ocupado ? 1 : 0, 4, dt)
    // o número só troca quando a próxima pessoa chega, não na batida do carimbo
    if (c.dono !== live.senha || !s.started) { c.dono = live.senha; c.numero = s.served + 1 }
    c.sala.atualizar(dt, c.t, calmo, letreiro(s, c.numero), s.event?.kind === 'sexta', s.dia)
    c.multidao.atualizar(dt, c.t, calmo, c.abre * RECUO_CHEFE, c.abre, abertura)
    c.frente.atualizar(dt, c.t, calmo, c.abre * RECUO_CHEFE, c.abre, live.phase === 'charging' ? live.charge : 0, chefe, ocupado, abertura)
  })

  return <group ref={raiz} />
}
