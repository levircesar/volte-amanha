import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { live, useGame } from '../game/engine.ts'
import { LOTOU } from '../game/abertura.ts'
import { ladoAtual } from './olhar.ts'
import { fx } from './fx.tsx'
import { damp, lerp, useWide } from './kit.tsx'

/** Câmera em metros: olha para -Z, com respiração, inclinação ao carregar e tremor por trauma². */
export function CameraRig() {
  const camera = useThree(s => s.camera), size = useThree(s => s.size), k = useWide(), lean = useRef(0), giro = useRef(0), fim = useRef(0), pro = useRef(0)
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    camera.fov = lerp(72, 56, k); camera.near = 0.05; camera.far = 60; camera.updateProjectionMatrix()
  }, [camera, size, k])
  useFrame((_, delta) => {
    giro.current = damp(giro.current, ladoAtual(), fx.reduced ? 30 : 7, Math.min(delta, 0.05))
    const g = giro.current, ag = Math.abs(g)
    const t = fx.t, calm = fx.reduced ? 0 : 1, s = fx.trauma * fx.trauma * calm
    lean.current = damp(lean.current, live.phase === 'charging' ? live.charge : 0, 6, fx.dt)
    camera.position.set(
      (g < 0 ? g * lerp(-1.25, -0.2, k) : g * 0.5) + Math.sin(t * 0.5) * 0.008 * calm + Math.sin(t * 71) * 0.03 * s,
      lerp(1.25, 1.15, k) + Math.max(0, g) * 0.25 + Math.sin(t * 0.8) * 0.006 * calm + Math.sin(t * 83 + 1) * 0.033 * s,
      lerp(1.65, 1.55, k) + ag * 0.2 - lean.current * 0.045 * calm)
    camera.rotation.set(-0.4 + (g < 0 ? ag * 0.06 : 0) + Math.sin(t * 77 + 2) * 0.014 * s, -g * (1.1 + (g < 0 ? (1 - k) * 0.22 : 0)), Math.sin(t * 61 + 4) * 0.022 * s, 'YXZ')
    // prólogo: olha para a porta, por cima do balcão, e volta à posição de trabalho
    pro.current = damp(pro.current, useGame.getState().abertura && live.abertura < LOTOU ? 1 : 0, fx.reduced ? 30 : useGame.getState().abertura && live.abertura < 0.5 ? 60 : 3.2, Math.min(delta, 0.05))
    if (pro.current > 0.001) { camera.position.y += 0.12 * pro.current; camera.position.z -= 0.35 * pro.current; camera.rotation.x += 0.26 * pro.current }
    const acabou = useGame.getState().ended // no final, a câmera passa por cima do balcão até o salão
    fim.current = damp(fim.current, acabou ? 1 : 0, fx.reduced ? 30 : acabou ? 1.7 : 6, Math.min(delta, 0.05))
    const f = fim.current; if (f < 0.001) return
    camera.position.set(lerp(camera.position.x, Math.sin(t * 0.3) * 0.12 * calm, f), lerp(camera.position.y, 0.5, f) + Math.sin(f * Math.PI) * 0.25, lerp(camera.position.z, lerp(-0.05, -0.6, k), f))
    camera.rotation.set(lerp(camera.rotation.x, -0.2, f), camera.rotation.y * (1 - f) + Math.sin(t * 0.3) * 0.04 * calm * f, camera.rotation.z, 'YXZ')
  }, -50)
  return null
}
