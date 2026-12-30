import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type V3 = [number, number, number]

/**
 * A mesa é modelada em "unidades de mesa" (3 un = 1 m) dentro de um grupo com escala 1/U.
 * Origem = centro do papel, tampo em y=0. Câmera, Fila e Eventos usam metros.
 */
export const U = 3
export const TILT = 0.16
export const PAD_W = 3.1
export const PAD_L = 3.05
export const BOARD: V3 = [0, (PAD_L / 2) * Math.sin(TILT) + 0.005, 0]
export const PAPER_W = 1.5
export const PAPER_H = 2.04
/** Alvo do carimbo, em coordenadas da prancheta (x direita, z para o jogador). */
export const STAMP_X = 0.14
export const STAMP_Z = 0.56
export const HIT = new THREE.Vector3(STAMP_X, BOARD[1] - STAMP_Z * Math.sin(TILT), BOARD[2] + STAMP_Z * Math.cos(TILT))

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Aproximação exponencial, independente da taxa de quadros. */
export const damp = (a: number, b: number, lambda: number, dt: number) => b + (a - b) * Math.exp(-lambda * dt)
export const backOut = (t: number) => { const c = 1.9, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u }
export const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c) }
export const rnd = (a = 1, b = 0) => b + Math.random() * (a - b)

/** Mola com subpassos fixos: mesmo comportamento a 30, 60 ou 144 fps. */
export class Spring {
  x: number; v = 0; target: number; k: number; c: number; private acc = 0
  constructor(x: number, k = 320, c = 16) { this.x = x; this.target = x; this.k = k; this.c = c }
  step(dt: number) {
    const h = 1 / 240
    this.acc = Math.min(this.acc + dt, 0.1)
    while (this.acc >= h) { this.v += ((this.target - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; this.acc -= h }
    return this.x
  }
}

/** 0 = retrato de celular, 1 = paisagem. */
export function useWide() { return useThree(s => clamp(s.size.width / Math.max(1, s.size.height) - 0.5)) }
/** Aproxima do centro os objetos laterais quando a tela é estreita. */
export const px = (x: number, k: number) => Math.sign(x) * (1.6 + (Math.abs(x) - 1.6) * lerp(0.3, 1, k))

const lathe = (pts: [number, number][], seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg)
export const G = {
  box: new RoundedBoxGeometry(1, 1, 1, 3, 0.07),
  hard: new THREE.BoxGeometry(1, 1, 1),
  sph: new THREE.SphereGeometry(1, 28, 20),
  low: new THREE.SphereGeometry(1, 10, 8),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 28),
  cone: new THREE.ConeGeometry(1, 1, 20),
  cap: new THREE.CapsuleGeometry(0.5, 1, 6, 18), // altura total 2
  tor: new THREE.TorusGeometry(1, 0.16, 10, 32),
  thin: new THREE.TorusGeometry(1, 0.07, 8, 32),
  plane: new THREE.PlaneGeometry(1, 1),
  handle: lathe([[0, 0], [0.17, 0], [0.15, 0.1], [0.1, 0.22], [0.095, 0.4], [0.13, 0.55], [0.2, 0.68], [0.22, 0.8], [0.18, 0.92], [0.09, 0.98], [0, 1]]),
  glass: lathe([[0, 0], [0.13, 0], [0.17, 0.42], [0.155, 0.42], [0.12, 0.03], [0, 0.03]]),
  coxinha: lathe([[0, -0.5], [0.24, -0.47], [0.42, -0.3], [0.46, -0.08], [0.38, 0.14], [0.22, 0.36], [0.1, 0.56], [0.03, 0.68], [0, 0.7]], 16),
}
const mats = new Map<string, THREE.MeshStandardMaterial>()
export function mat(color: string, rough = 0.72, metal = 0) {
  const key = color + rough + '|' + metal
  let m = mats.get(key)
  if (!m) mats.set(key, m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }))
  return m
}

interface MProps { g?: THREE.BufferGeometry; c?: string; m?: THREE.Material; p?: V3; s?: number | V3; r?: V3; cast?: boolean; rough?: number; metal?: number }
/** Malha curta: geometria compartilhada + material em cache. */
export function M({ g = G.box, c = '#fff', m, p, s, r, cast = false, rough, metal }: MProps) {
  return <mesh geometry={g} material={m ?? mat(c, rough, metal)} position={p ?? [0, 0, 0]} scale={s ?? 1} rotation={r ?? [0, 0, 0]} castShadow={cast} receiveShadow />
}
