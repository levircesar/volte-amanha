import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { live, useGame } from '../../game/engine.ts'
import { on } from '../../game/bus.ts'
import { criarSala } from './sala.ts'
import { criarMultidao } from './multidao.ts'
import { criarFrente } from './frente.ts'
import { aprox } from './geo.ts'

/** Quantos lugares a fila recua enquanto o chefão ocupa o guichê, e quanto ele leva para ir embora. */
const RECUO_CHEFE = 3.4, SAIDA_CHEFE = 7

function criarCena() {
  const s = useGame.getState()
  return { sala: criarSala(), multidao: criarMultidao(), frente: criarFrente(s.doc.visitor), calma: window.matchMedia('(prefers-reduced-motion: reduce)'), t: 0, abre: s.boss ? 1 : 0, saida: 0, ocupado: !!s.boss }
}

export default function Fila() {
  const raiz = useRef<Group>(null), cena = useRef<ReturnType<typeof criarCena> | null>(null)

  useEffect(() => {
    const c = cena.current = criarCena(), grupo = raiz.current!, partes = [c.sala, c.multidao, c.frente]
    for (const p of partes) grupo.add(p.objeto)
    const vestir = () => { const l = useGame.getState().levels; c.multidao.vestir(l); c.frente.vestir(l) }
    vestir()
    const guicheOcupado = () => !!useGame.getState().boss || c.saida > 0
    const fins = [
      useGame.subscribe((s, a) => { if (s.levels !== a.levels) vestir() }),
      on('impact', e => {
        const ocupado = guicheOcupado()
        c.frente.carimbar(e.quality, ocupado); c.sala.piscar(); c.multidao.pulo()
        if (e.total > 1) c.multidao.fugir('atendido', Math.min(16, e.total - 1)) // o clique leva um monte de gente junto
        if (!ocupado) c.multidao.avancar(Math.max(1, Math.min(4, Math.round(1 + Math.log2(Math.max(1, e.people))))))
      }),
      on('newDoc', d => c.frente.chegar(d.visitor, guicheOcupado())),
      on('bossEnd', () => { c.saida = SAIDA_CHEFE }),
      on('poder', p => { if (p.id === 'decreto') { c.multidao.onda(); c.frente.onda(); c.multidao.fugir('caixa'); return } if (p.id === 'raio' || p.id === 'gigante') { c.multidao.onda(); c.frente.onda() } if (p.id === 'caixa' || p.id === 'pamonha' || p.id === 'ovni') c.multidao.fugir(p.id); else if (p.id === 'digital' || p.id === 'feriado' || p.id === 'buraco') c.multidao.fugir(p.id === 'buraco' ? 'ovni' : p.id === 'feriado' ? 'pamonha' : 'caixa'); else if (p.people > 0 && !guicheOcupado()) c.multidao.avancar(3) }),
      on('milestone', () => { c.multidao.onda(); c.frente.onda() }),
    ]
    return () => { for (const f of fins) f(); cena.current = null; for (const p of partes) { grupo.remove(p.objeto); p.liberar() } }
  }, [])

  useFrame((_, delta) => {
    const c = cena.current; if (!c) return
    const dt = Math.min(delta, 0.05), s = useGame.getState(), chefe = !!s.boss, calmo = c.calma.matches
    c.multidao.objeto.visible = c.frente.objeto.visible = !s.ended // fila zerada
    const abertura = s.abertura ? live.abertura : 99
    c.t += dt; c.saida = chefe ? 0 : Math.max(0, c.saida - Math.min(delta, 0.25))
    const ocupado = chefe || c.saida > 0
    if (c.ocupado !== ocupado) {
      c.ocupado = ocupado
      if (!ocupado && live.phase !== 'cooldown') c.frente.chegar(s.doc.visitor, false) // no cooldown, o próximo newDoc já chama
    }
    c.abre = aprox(c.abre, ocupado ? 1 : 0, 4, dt)
    c.sala.atualizar(dt, c.t, calmo, s.served, s.event?.kind === 'sexta')
    c.multidao.atualizar(dt, c.t, calmo, c.abre * RECUO_CHEFE, c.abre, abertura)
    c.frente.atualizar(dt, c.t, calmo, c.abre * RECUO_CHEFE, c.abre, live.phase === 'charging' ? live.charge : 0, chefe, ocupado, abertura)
  })

  return <group ref={raiz} />
}
