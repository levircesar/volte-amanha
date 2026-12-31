import { Leva } from './Leva.tsx'
import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Color, Fog, type DirectionalLight, type HemisphereLight } from 'three'
import { Environment, Lightformer } from '@react-three/drei'
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useGame } from '../game/engine.ts'
import { usePausa } from '../ui/pausa.ts'
import { CameraRig } from './CameraRig.tsx'
import { Desk } from './Desk.tsx'
import { FxClock } from './fx.tsx'
import { atualizarLuz, luz } from './hora.ts'
import { BOARD, TILT, U } from './kit.tsx'
import { Monitor } from './Monitor.tsx'
import { Paper } from './Paper.tsx'
import { Particles } from './Particles.tsx'
import { Ring } from './Ring.tsx'
import { Ghosts, Maos } from './Stamp.tsx'
import Poderes from './poderes/index.tsx'
import Setor from './setor/index.tsx'
import PoderesFinais from './poderes/Finais.tsx'
import Finais from './finais/index.tsx'
import Fila from './fila/index.tsx'
import Eventos from './eventos/index.tsx'

function Lights() {
  const sol = useRef<DirectionalLight>(null), ceu = useRef<HemisphereLight>(null)
  useFrame(({ scene }, dt) => {
    atualizarLuz(Math.min(dt, 0.1)); if (!sol.current || !ceu.current) return
    sol.current.color.copy(luz.sol); sol.current.intensity = luz.forca; ceu.current.intensity = luz.ambiente
    sol.current.position.z = 2 - (luz.hora - 15) * 0.16 // o sol anda pouco: a sombra muda, a mesa não
    if (scene.background instanceof Color) scene.background.copy(luz.nevoa)
    if (scene.fog instanceof Fog) scene.fog.color.copy(luz.nevoa)
    scene.environmentIntensity = 0.45 * (1 - luz.noite * 0.75)
  }, -90)
  return <>
    <hemisphereLight ref={ceu} args={['#fff0d2', '#8a6a4c', 0.95]} />
    {/* única luz com sombra da cena */}
    <directionalLight ref={sol} position={[3.6, 5.2, 2]} intensity={2.5} color="#ffd596" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.012} shadow-radius={5}>
      <orthographicCamera attach="shadow-camera" args={[-4.5, 4.5, 4.5, -4.5, 0.1, 16]} />
    </directionalLight>
    <directionalLight position={[-3, 2, -5]} intensity={0.55} color="#ffb77a" />
    <Environment resolution={64} frames={1} environmentIntensity={0.45}>
      <color attach="background" args={['#8a7355']} />
      <Lightformer form="rect" intensity={3} color="#ffdca0" position={[5, 4, 2]} scale={[5, 4, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.2} color="#ffeccc" position={[0, 5, -3]} scale={[8, 2, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={0.7} color="#a9d3c4" position={[-5, 2, 1]} scale={[3, 4, 1]} target={[0, 0, 0]} />
    </Environment>
  </>
}

export default function Scene() {
  // a árvore cobre a tela inteira: desenhar a sala atrás dela só pesava
  const pausa = usePausa(s => s.aberta), coberta = useGame(s => s.treeOpen) && !pausa
  return <Canvas frameloop={coberta ? 'never' : 'always'} shadows="percentage" dpr={[1, 1.75]} camera={{ position: [0, 1.15, 1.55], fov: 56, near: 0.05, far: 60 }} gl={{ antialias: false, powerPreference: 'high-performance' }} style={{ touchAction: 'none' }}>
    <color attach="background" args={['#f2d9a6']} />
    <fog attach="fog" args={['#f2d9a6', 8, 22]} />
    <FxClock />
    <CameraRig />
    <Lights />
    <group scale={1 / U}>
      <Desk />
      <Monitor />
      <Ghosts />
      <group position={BOARD} rotation={[TILT, 0, 0]}><Ring /><Leva /><Paper /><Maos /></group>
      <Particles />
    </group>
    <Fila />
    <Setor />
    <Poderes /><PoderesFinais />
    <Finais />
    <Eventos />
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.25} intensity={0.55} radius={0.7} />
      <Vignette offset={0.28} darkness={0.5} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <SMAA />
    </EffectComposer>
  </Canvas>
}
