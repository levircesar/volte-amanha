import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import type { Group } from 'three'
import { on } from '../../game/bus.ts'
import { EVENTOS, actions, useGame } from '../../game/engine.ts'
import { Alvo, Seta, meiaLargura } from './Alvo.tsx'
import { acordar, aquecer, fundir, materialToon, menosMovimento, suave } from './util.ts'
import type { Peca } from './util.ts'

const N = EVENTOS.ventania.need, Z = -0.6
const PAPEIS = Array.from({ length: N }, (_, i) => i)

function criar() {
  const linha = (y: number, w: number, c = '#b9ab93'): Peca => ({ g: new BoxGeometry(w, 0.016, 0.014), c, p: [(w - 0.2) / 2, y, 0] })
  return {
    folha: fundir([
      { g: new BoxGeometry(0.27, 0.36, 0.008), c: '#fffaf0' }, { g: new BoxGeometry(0.2, 0.026, 0.014), c: '#24469c', p: [0, 0.12, 0] },
      linha(0.07, 0.2), linha(0.035, 0.17), linha(0, 0.2), linha(-0.035, 0.12), { g: new BoxGeometry(0.1, 0.06, 0.014), c: '#d8322a', p: [0.05, -0.11, 0], r: [0, 0, 0.2] },
    ]),
    papel: materialToon(0.85),
  }
}

/** O vento levou a papelada: cada folha voa num laço próprio, e um clique traz a folha para a mesa. */
export default function Ventania() {
  const ativo = useGame(s => s.event?.kind === 'ventania'), kit = useMemo(criar, [])
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  const fora = useRef<Group>(null), folhas = useRef<(Group | null)[]>([]), quadros = useRef(0)
  /** pega[i]: segundos desde que a folha foi pega; -1 = no ar */
  const st = useRef({ modo: 'fora' as 'fora' | 'ativo' | 'sair', t: 0, ganhou: false, clicada: -1, pega: new Float32Array(N).fill(-1), de: new Float32Array(N * 3) })
  useEffect(() => {
    const pegar = (i: number) => { const s = st.current, f = folhas.current[i]; if (i < 0 || !f || s.pega[i]! >= 0) return; s.pega[i] = 0; f.position.toArray(s.de, i * 3) }
    const fins = [
      on('eventHit', e => { if (e.kind !== 'ventania') return; const s = st.current; pegar(s.clicada >= 0 && s.pega[s.clicada]! < 0 ? s.clicada : s.pega.indexOf(-1)); s.clicada = -1 }),
      on('eventEnd', e => { if (e.kind === 'ventania') { const s = st.current; s.modo = 'sair'; s.t = 0; s.ganhou = e.won } }),
    ]
    return () => fins.forEach(f => f())
  }, [])
  useFrame(({ camera, size }, delta) => {
    const g = fora.current; if (!g) return
    const s = st.current, dt = Math.min(delta, 0.05), tem = useGame.getState().event?.kind === 'ventania'
    if (tem && s.modo !== 'ativo') { s.modo = 'ativo'; s.t = 0; s.clicada = -1; s.pega.fill(-1); acordar(g, quadros) }
    if (s.modo === 'fora') { aquecer(g, quadros); return }
    if (s.modo === 'ativo' && !tem) { s.modo = 'sair'; s.t = 0; s.ganhou = false }
    if (s.modo === 'sair' && s.t > 0.9) { s.modo = 'fora'; g.visible = false; return }
    s.t += dt
    const meia = meiaLargura(camera, size.width, size.height, Z, 1.45, 0.2), v = menosMovimento() ? 0.35 : 1, foge = s.modo === 'sair' ? s.t * s.t * 4 : 0
    for (let i = 0; i < N; i++) {
      const f = folhas.current[i]; if (!f) continue
      if (s.pega[i]! >= 0) { // cai na mesa e some na pilha
        const k = suave((s.pega[i]! += dt) / 0.4), o = i * 3
        f.visible = k < 1
        f.position.set(s.de[o]! * (1 - k), s.de[o + 1]! * (1 - k) + 0.1 * k + Math.sin(k * Math.PI) * 0.15, s.de[o + 2]! + 0.35 * k); f.scale.setScalar(1.15 - k * 0.55); f.rotation.x *= 1 - k
        continue
      }
      const a = i * 2.4, t = s.t * v, entra = suave((s.t - i * 0.09) / 0.7)
      f.visible = entra > 0
      f.position.set(Math.sin(t * (0.62 + i * 0.045) + a) * meia + foge, 0.62 + Math.sin(t * (0.9 + (i % 3) * 0.17) + a * 1.7) * 0.32 + (1 - entra) * 0.7 + foge * 0.4, Z + Math.sin(t * 0.7 + a) * 0.18)
      f.rotation.set(Math.sin(t * 2.1 + a) * 0.45 - 0.25, Math.sin(t * 1.6 + a * 2) * 0.6, Math.sin(t * 1.3 + a) * 0.5)
      f.scale.setScalar(entra)
    }
  })
  return <group ref={fora} visible={false}>
    {PAPEIS.map(i => <group key={i} ref={g => { folhas.current[i] = g }}>
      {ativo && <Alvo tam={[0.36, 0.44, 0.12]} acertar={() => { const s = st.current; if (s.pega[i]! >= 0) return; s.clicada = i; actions.hitEvent() }} />}
      <mesh geometry={kit.folha} material={kit.papel} castShadow />
      {i === 0 && <Seta y={0.32} />}
    </group>)}
  </group>
}
