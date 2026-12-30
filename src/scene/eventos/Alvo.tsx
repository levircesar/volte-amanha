import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { MeshBasicMaterial, PerspectiveCamera } from 'three'
import type { Camera, Mesh } from 'three'
import type { V3 } from './util.ts'

const AMARELO = new MeshBasicMaterial({ color: [1.5, 0.95, 0.15] as unknown as number })
AMARELO.color.setRGB(1.5, 0.95, 0.15)

/** Área de clique de um evento: invisível, folgada e sem erguer o carimbo. Só monte durante o evento: malhas com visible=false ainda recebem raycast. */
export function Alvo({ tam, p = [0, 0, 0], acertar }: { tam: V3; p?: V3; acertar: () => void }) {
  const tela = useThree(s => s.gl.domElement), antes = useRef<string | null>(null)
  const soltar = () => { if (antes.current !== null) { tela.style.cursor = antes.current; antes.current = null } }
  useEffect(() => () => { if (antes.current !== null) { tela.style.cursor = antes.current; antes.current = null } }, [tela])
  return <mesh visible={false} position={p}
    onPointerDown={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); e.nativeEvent.stopPropagation(); acertar() }}
    onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (antes.current === null) antes.current = tela.style.cursor; tela.style.cursor = 'pointer' }}
    onPointerOut={soltar}>
    <boxGeometry args={tam} />
  </mesh>
}
/** A setinha amarela que balança em cima do que é para clicar, igual à do monitor. */
export function Seta({ y, ref }: { y: number; ref?: React.Ref<Mesh> }) {
  return <mesh ref={ref} position={[0, y, 0]} rotation={[Math.PI, 0, 0]} scale={[0.07, 0.14, 0.07]} material={AMARELO}><coneGeometry args={[1, 1, 16]} /></mesh>
}
/** Metade da largura visível na altura da mesa, para o alvo nunca sair da tela do celular. */
export function meiaLargura(camera: Camera, largura: number, altura: number, z: number, max: number, folga = 0.3) {
  const fov = camera instanceof PerspectiveCamera ? camera.fov : 50
  return Math.max(0.3, Math.min(max, Math.tan(fov * Math.PI / 360) * Math.hypot(camera.position.y, camera.position.z - z) * largura / altura - folga))
}
