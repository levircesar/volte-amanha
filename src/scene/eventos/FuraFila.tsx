import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { on } from '../../game/bus.ts'
import { actions, useGame } from '../../game/engine.ts'
import { Alvo, Seta, meiaLargura } from './Alvo.tsx'
import { acordar, amortece, aquecer, bola, fundir, materialToon, menosMovimento, tubo } from './util.ts'

const Z = -1.02, EMBAIXO = -0.95, PELE = '#e0a878', SOBRETUDO = '#8a6a43', CHAPEU = '#4a3526'
/** Segundos à mostra e escondido. */
const FICA = 1.9, SOME = 0.38

function criar() {
  return {
    corpo: fundir([
      { g: new CapsuleGeometry(0.2, 0.3, 8, 20), c: SOBRETUDO, p: [0, 0.02, 0], s: [1.15, 1, 0.8] },
      { g: new TorusGeometry(0.15, 0.05, 10, 24), c: '#75583a', p: [0, 0.27, 0], r: [Math.PI / 2, 0, 0] },
      bola(PELE, 0.2, [0, 0.45, 0], [1, 1.05, 0.95]),
      bola(PELE, 0.05, [0, 0.43, 0.2]),
      // disfarce: bigode postiço, óculos e chapéu
      tubo('#2b1a10', [0, 0.375, 0.2], [-0.1, 0.35, 0.165], 0.026), tubo('#2b1a10', [0, 0.375, 0.2], [0.1, 0.35, 0.165], 0.026),
      bola('#17141a', 0.058, [-0.075, 0.49, 0.165], [1, 0.8, 0.4]), bola('#17141a', 0.058, [0.075, 0.49, 0.165], [1, 0.8, 0.4]), tubo('#17141a', [-0.03, 0.495, 0.19], [0.03, 0.495, 0.19], 0.01),
      { g: new CylinderGeometry(0.3, 0.3, 0.025, 28), c: CHAPEU, p: [0, 0.575, 0], r: [0.08, 0, 0] },
      { g: new CylinderGeometry(0.15, 0.19, 0.17, 24), c: CHAPEU, p: [0, 0.665, -0.01], r: [0.08, 0, 0] },
      { g: new CylinderGeometry(0.193, 0.196, 0.04, 24), c: '#d8322a', p: [0, 0.6, -0.003], r: [0.08, 0, 0] },
    ]),
    mao: fundir([tubo(SOBRETUDO, [0, -0.2, 0], [0, 0.02, 0], 0.055), { g: new SphereGeometry(0.06, 16, 12), c: PELE, p: [0, 0.08, 0] }, tubo(PELE, [0, 0.1, 0], [0, 0.2, 0], 0.02)]),
    pano: materialToon(0.8),
  }
}

/** Ele brota atrás do balcão, some e brota em outro lugar. Um clique por aparição. */
export default function FuraFila() {
  const ativo = useGame(s => s.event?.kind === 'furafila'), kit = useMemo(criar, [])
  useEffect(() => () => { for (const x of Object.values(kit)) x.dispose() }, [kit])
  const fora = useRef<Group>(null), raiz = useRef<Group>(null), mao = useRef<Group>(null), seta = useRef<Mesh>(null), quadros = useRef(0)
  const st = useRef({ modo: 'fora' as 'fora' | 'ativo' | 'sair', t: 0, r: 0, x: 0, y: EMBAIXO, emPe: true, casa: 0, susto: 0 })
  useEffect(() => {
    const fins = [
      on('eventHit', e => { if (e.kind === 'furafila') { const s = st.current; s.emPe = false; s.t = 0; s.susto = 1 } }),
      on('eventEnd', e => { if (e.kind === 'furafila') { const s = st.current; s.modo = 'sair'; s.t = 0 } }),
    ]
    return () => fins.forEach(f => f())
  }, [])
  useFrame(({ camera, size }, delta) => {
    const g = fora.current, r = raiz.current; if (!g || !r) return
    const s = st.current, dt = Math.min(delta, 0.05), ev = useGame.getState().event, tem = ev?.kind === 'furafila'
    if (tem && s.modo !== 'ativo') { Object.assign(s, { modo: 'ativo', t: 0, r: 0, y: EMBAIXO, emPe: true, casa: 3, susto: 0 }); acordar(g, quadros) }
    if (s.modo === 'fora') { aquecer(g, quadros); return }
    if (s.modo === 'ativo' && !tem) { s.modo = 'sair'; s.t = 0 }
    s.t += dt; s.r += dt; s.susto = Math.max(0, s.susto - dt * 3)
    const meia = meiaLargura(camera, size.width, size.height, Z, 1.35)
    if (s.modo === 'ativo') {
      if (s.emPe && s.t > FICA) { s.emPe = false; s.t = 0 }
      else if (!s.emPe && s.t > SOME) { s.emPe = true; s.t = 0; s.casa = (s.casa + 1 + Math.floor(Math.random() * 3)) % 5 } // nunca a mesma casa
      if (s.emPe && s.t < dt * 1.5) s.y = EMBAIXO
    } else if (s.t > 0.6) { s.modo = 'fora'; g.visible = false; return }
    if (s.emPe && s.y < EMBAIXO + 0.05) s.x = (s.casa / 2 - 1) * meia
    s.y = amortece(s.y, s.emPe && s.modo === 'ativo' ? 0.02 : EMBAIXO, s.emPe ? 13 : 16, dt)
    r.position.set(s.x, s.y, Z)
    const calmo = menosMovimento() ? 0.3 : 1
    r.rotation.set(0, Math.sin(s.r * 5) * 0.35 * calmo - s.x * 0.2, Math.sin(s.r * 3.1) * 0.06 * calmo + s.susto * 0.35)
    r.scale.set(1 + s.susto * 0.2, 1 - s.susto * 0.22, 1)
    if (mao.current) mao.current.rotation.z = -0.35 + Math.sin(s.r * 11) * 0.3 * calmo
    if (seta.current) { seta.current.visible = s.emPe && s.modo === 'ativo'; seta.current.position.y = 0.95 + Math.sin(s.r * 6) * 0.04 }
  })
  const acertar = () => { const s = st.current; if (s.emPe && s.y > EMBAIXO + 0.25) actions.hitEvent() }
  return <group ref={fora} visible={false}>
    <group ref={raiz}>
      {ativo && <Alvo tam={[0.75, 1.1, 0.5]} p={[0, 0.4, 0]} acertar={acertar} />}
      <mesh geometry={kit.corpo} material={kit.pano} castShadow />
      <group ref={mao} position={[0.33, 0.2, 0.08]}><mesh geometry={kit.mao} material={kit.pano} castShadow /></group>
      <Seta ref={seta} y={0.95} />
    </group>
  </group>
}
