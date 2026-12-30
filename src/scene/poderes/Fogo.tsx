import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FOGO_COMBO, useGame } from '../../game/engine.ts'
import { fx } from '../fx.tsx'
import { G, damp } from '../kit.tsx'

const N = 26, o = new THREE.Object3D(), cor = new THREE.Color()
/** Chamas em volta do carimbo; vivem dentro do grupo dele, em unidades de mesa. */
export function Fogo() {
  const m = useRef<THREE.InstancedMesh>(null), forca = useRef(0)
  useFrame(() => {
    const im = m.current; if (!im) return
    const s = useGame.getState(), aceso = !!s.levels.fogo && s.combo >= FOGO_COMBO
    forca.current = damp(forca.current, aceso ? Math.min(1.35, 0.85 + s.combo / 80) : 0, 6, fx.dt)
    im.visible = forca.current > 0.03; if (!im.visible) return
    const t = fx.t * (fx.reduced ? 0.6 : 1.9)
    for (let i = 0; i < N; i++) {
      const u = (t * (0.7 + (i % 5) * 0.09) + i * 0.377) % 1, a = i * 2.4, larg = 1 - u
      const w = (0.05 + (i % 3) * 0.025) * Math.sin(Math.min(1, u * 1.6 + 0.2) * Math.PI) * forca.current
      o.position.set(Math.cos(a) * 0.5 * (0.6 + larg * 0.45) + Math.sin(t * 5 + i) * 0.03, 0.12 + u * 0.75, Math.sin(a) * 0.27 * (0.6 + larg * 0.5))
      o.rotation.set(Math.sin(t * 4 + i) * 0.15, a, Math.cos(t * 5 + i * 2) * 0.15); o.scale.set(w, w * 4.2, w); o.updateMatrix()
      im.setMatrixAt(i, o.matrix); im.setColorAt(i, cor.setRGB(2.3 - u * 0.9, 1.35 * larg + 0.18, 0.16 * larg))
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={m} args={[G.cone, undefined, N]} frustumCulled={false} visible={false}><meshBasicMaterial transparent opacity={0.8} depthWrite={false} /></instancedMesh>
}
