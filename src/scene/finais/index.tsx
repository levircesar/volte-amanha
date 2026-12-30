import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { useGame } from '../../game/engine.ts'
import { fx } from '../fx.tsx'
import { criarCena } from './cenas.ts'
import type { Cena } from './cenas.ts'

/** Cena de encerramento: só existe quando a partida termina. */
export default function Finais() {
  const id = useGame(s => s.ended ? s.final ?? 'padrao' : null), raiz = useRef<Group>(null), cena = useRef<Cena | null>(null), t = useRef(0)
  useEffect(() => {
    if (!id) return
    const c = cena.current = criarCena(id), g = raiz.current!; t.current = 0; g.add(c.objeto)
    return () => { g.remove(c.objeto); c.liberar(); cena.current = null }
  }, [id])
  useFrame((_, dt) => { t.current += Math.min(dt, 0.05); cena.current?.atualizar(t.current, fx.reduced) })
  return <group ref={raiz} position={[0, -1, -3.5]} />
}
