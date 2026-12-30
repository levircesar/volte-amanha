import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MAX_CHARGE, live, useGame } from '../game/engine.ts'
import { fx } from './fx.tsx'
import { G, damp } from './kit.tsx'

const SIZE = 4.2
/** Quanto o anel passa à frente do que está deitado na mesa: vence o leque de papéis, mas perde para o carimbo e a mão, que ficam bem mais altos. Só a profundidade muda, não o desenho. */
const FRENTE = 0.35
const vert = `varying vec2 vP; void main(){ vP=(uv-.5)*${SIZE.toFixed(2)}; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v;
  vec4 p=projectionMatrix*vec4(v.xyz*(1.-${FRENTE}/length(v.xyz)),1.); gl_Position.z=p.z/p.w*gl_Position.w; }`
// Carga 1.0 fica ao meio-dia; o ponteiro anda no sentido horário e depois do meio-dia passou do ponto (vermelho).
const frag = `
varying vec2 vP; uniform float uC,uW,uA,uHit,uT;
const float MX=${MAX_CHARGE.toFixed(3)}; const float R=1.36;
float band(float d,float w){ float a=max(fwidth(d),.0001)*1.2; return 1.-smoothstep(w-a,w+a,abs(d)); }
void main(){
  float r=length(vP), a=atan(vP.x,vP.y);
  float q=fract(a/6.2831853+1./MX)*MX;
  float isP=step(abs(q-1.),uW);
  float inside=step(abs(uC-1.),uW)*uA;
  float over=step(1.+uW,uC);
  vec3 col=vec3(.045,.03,.02); float al=band(r-R,.085)*mix(.35,.75,uA);
  vec3 zone=q<.35?vec3(.20,.18,.16):(q>1.?vec3(.55,.05,.03):vec3(.34,.21,.08));
  col=mix(col,zone,band(r-R,.06));
  // preenchimento
  float fill=step(q,uC)*uA*band(r-R,.06);
  vec3 fc=over>.5?vec3(1.5,.16,.08):(uC<.35?vec3(.75,.68,.58):vec3(1.35,.72,.12));
  fc=mix(fc,vec3(.25,2.1,.55),inside);
  col=mix(col,fc,fill);
  // janela perfeita, sempre visível
  float pz=isP*band(r-R,.13);
  col=mix(col,mix(vec3(.06,.62,.2),vec3(.35,2.6,.75),inside),pz); al=max(al,pz*mix(.75,1.,uA));
  // ponteiro
  float dq=abs(q-uC)*6.2831853/MX*r;
  float nd=(1.-smoothstep(.028,.045,dq))*band(r-R,.17)*uA;
  col=mix(col,vec3(1.7,1.65,1.5),nd); al=max(al,nd);
  // aro que fecha: encosta no anel exatamente em carga 1
  float rc=R*(1.+max(0.,1.-uC)*.42);
  float cl=band(r-rc,.018)*uA*step(.05,uC)*(1.-over);
  col=mix(col,mix(vec3(1.5,1.3,.8),vec3(.4,2.4,.8),inside),cl); al=max(al,cl*.8);
  // brilho verde na hora certa
  float g=exp(-abs(r-R)*9.)*inside*(.58+.08*sin(uT*9.));
  col+=vec3(.1,1.1,.35)*g; al=max(al,g*.7);
  // onda do impacto
  float hw=band(r-(R+(1.-uHit)*.55),.035)*uHit;
  col=mix(col,vec3(1.9,1.4,.5),hw); al=max(al,hw*.8);
  if(al<.004) discard;
  gl_FragColor=vec4(col,al);
}`

export function Ring() {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ uC: { value: 0 }, uW: { value: 0.08 }, uA: { value: 0 }, uHit: { value: 0 }, uT: { value: 0 } }), [])
  useFrame(() => {
    const u = mat.current?.uniforms; if (!u) return
    const on = (live.phase === 'charging' || live.phase === 'slamming') && !useGame.getState().abertura
    u.uA!.value = damp(u.uA!.value, on ? 1 : 0, on ? 30 : 9, fx.dt)
    if (on) u.uC!.value = live.charge // sem suavização: é a referência de tempo do jogador
    u.uW!.value = useGame.getState().stats.perfectWindow
    u.uHit!.value = fx.flash; u.uT!.value = fx.t
  })
  return <mesh geometry={G.plane} scale={SIZE} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]} renderOrder={2}>
    <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={vert} fragmentShader={frag} transparent depthWrite={false} />
  </mesh>
}
