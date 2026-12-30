import { AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Vector2 } from 'three'
import type { CanvasTexture } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CHAO, Montador, caixa, capsula, cilindro, esfera, liberarTudo, sorteio, toro } from './geo.ts'
import type { Peca, V3 } from './geo.ts'
import { N_CARTAZES, pintarSenha, tela, texCartazes, texCeu, texFeixe, texHalo, texParede, texPiso, texRelogio, uvCartaz } from './texturas.ts'

const PI = Math.PI
const FUNDO = -14, FRENTE = 2.6, TETO = 2.8, ALT = TETO - CHAO, PORTA = 1.4, PORTA_ALTO = 1.5, COMP = FRENTE - FUNDO, MEIO = (FRENTE + FUNDO) / 2
const JANELAS = [-7, -10.2] as const, JY0 = 0.1, JY1 = 2.1
const LED: V3 = [2.45, 1.0, -3.3], RELOGIO: V3 = [-3.1, 1.05, -4.9], PLACA: V3 = [-0.2, 1.45, -10.4]

/** Plano com UV em metros reais, para a pintura continuar entre os pedaços. */
function plano(w: number, h: number, u0: number, v0: number, eu: number, ev: number) {
  const g = new PlaneGeometry(w, h), uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + uv.getX(i) * w) / eu, (v0 + uv.getY(i) * h) / ev)
  return g
}

/** Tudo que é parado e sem textura, num único mesh. */
function mobilia() {
  const m = new Montador(), r = sorteio(11), mad = '#a8693a', madE = '#7d4a27', aco = '#4d4a45'
  // teto e calçada
  m.add(new PlaneGeometry(8, COMP), '#efe0ba', [0, TETO, MEIO], [PI / 2, 0, 0]).add(new PlaneGeometry(24, 18), '#cdb287', [0, CHAO - 0.02, FUNDO - 9], [-PI / 2, 0, 0])
  // rodapés e porta
  for (const x of [-3.97, 3.97]) m.add(caixa(0.08, 0.16, COMP, 0.02), madE, [x, CHAO + 0.08, MEIO])
  for (const l of [-1, 1]) {
    m.add(caixa(4 - PORTA, 0.16, 0.08, 0.02), madE, [l * (4 + PORTA) / 2, CHAO + 0.08, FUNDO + 0.04])
    m.add(caixa(0.2, PORTA_ALTO - CHAO + 0.1, 0.34, 0.04), mad, [l * PORTA, (PORTA_ALTO + CHAO) / 2, FUNDO])
    m.add(caixa(0.09, 2.4, 1.25, 0.03), '#b87a45', [l * (PORTA + 0.3), CHAO + 1.22, FUNDO + 0.72], [0, l * 0.42, 0]) // folhas abertas
    m.add(caixa(0.12, 0.7, 0.8, 0.03), '#8fb9ac', [l * (PORTA + 0.3), CHAO + 1.6, FUNDO + 0.72], [0, l * 0.42, 0])
    m.add(esfera(0.07, 10, 8), '#ffc93c', [l * (PORTA + 0.42), CHAO + 1.05, FUNDO + 1.2])
  }
  m.add(caixa(PORTA * 2 + 0.4, 0.22, 0.38, 0.05), mad, [0, PORTA_ALTO + 0.08, FUNDO])

  // arquivos de aço na parede direita, um deles transbordando
  for (let i = 0; i < 3; i++) {
    const z = -3.95 - i * 0.68, h = i === 1 ? 1.3 : 1.45
    m.add(caixa(0.62, h, 0.6, 0.05), i === 1 ? '#8aa79a' : '#7d9aa0', [3.6, CHAO + h / 2, z], [0, 0, i === 1 ? 0.03 : 0])
    for (let g = 0; g < 4; g++) {
      const y = CHAO + h * (g + 0.5) / 4, sai = i === 1 && g === 3 ? 0.3 : 0
      m.add(caixa(0.06 + sai, h / 4 - 0.05, 0.52, 0.02), '#a3bcb8', [3.27 - sai / 2, y, z]).add(caixa(0.05, 0.03, 0.2, 0.012), '#e9d8b3', [3.21 - sai, y + 0.03, z])
      if (sai) for (let k = 0; k < 7; k++) m.add(caixa(0.02, 0.26, 0.4, 0.005), k % 2 ? '#fff8e4' : '#ffd98a', [3.02 + k * 0.045, y + 0.12 + r() * 0.06, z + (r() - 0.5) * 0.05], [0, 0, (r() - 0.5) * 0.5])
    }
    let y = CHAO + h
    for (let k = 0, n = 6 + Math.floor(r() * 6); k < n; k++) { // processos em cima
      const t = 0.035 + r() * 0.04; y += t
      m.add(caixa(0.36, t, 0.44, 0.012), ['#e8b04a', '#f3e6c8', '#c9584a', '#f3e6c8', '#6d8fb5'][Math.floor(r() * 5)]!, [3.6 + (r() - 0.5) * 0.1, y - t / 2, z + (r() - 0.5) * 0.08], [0, (r() - 0.5) * 0.6, 0])
    }
  }
  // longarina de cadeiras de plástico; a quebrada tem seu tijolo
  for (let i = 0; i < 5; i++) {
    const z = -4 - i * 0.62, c = ['#e0672f', '#2f7fb5', '#e0672f', '#e8b04a', '#2f7fb5'][i]!
    m.add(caixa(0.46, 0.07, 0.5, 0.035), c, [-3.5, CHAO + 0.45, z], [0, 0, 0.06]).add(caixa(0.07, 0.48, 0.5, 0.035), c, [-3.76, CHAO + 0.74, z], [0, 0, 0.16])
  }
  m.add(cilindro(0.03, 0.03, 3.1, 8), aco, [-3.55, CHAO + 0.38, -5.24], [PI / 2, 0, 0]).add(caixa(0.2, 0.09, 0.1, 0.01), '#b8573a', [-3.35, CHAO + 0.045, -5.86])
  for (const z of [-4, -5.24, -6.48]) m.add(cilindro(0.03, 0.04, 0.38, 8), aco, [-3.55, CHAO + 0.19, z]).add(caixa(0.5, 0.04, 0.08, 0.015), aco, [-3.55, CHAO + 0.02, z])

  // planta triste
  const px = 2.3, pz = -2.95
  m.add(cilindro(0.2, 0.14, 0.3, 20), '#c66a3d', [px, CHAO + 0.15, pz]).add(toro(0.2, 0.03), '#d98150', [px, CHAO + 0.3, pz], [PI / 2, 0, 0]).add(cilindro(0.18, 0.18, 0.02), '#4a3424', [px, CHAO + 0.29, pz]).add(capsula(0.022, 0.5, 8), '#6f7d3c', [px, CHAO + 0.56, pz], [0, 0, 0.08])
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * PI * 2 + r() * 0.4, h = 0.55 + (i % 3) * 0.17, dx = Math.sin(a), dz = Math.cos(a), cor = i % 4 === 0 ? '#a9853f' : i % 2 ? '#6f8f4a' : '#839a4e'
    m.add(esfera(0.13, 8, 6), cor, [px + dx * 0.1, CHAO + h + 0.02, pz + dz * 0.1], [0, a, 0], [0.5, 0.16, 1.1])
    m.add(esfera(0.13, 8, 6), cor, [px + dx * 0.23, CHAO + h - 0.1, pz + dz * 0.23], [0, a, 0], [0.4, 0.9, 0.14]) // ponta caída
  }
  m.add(esfera(0.1, 8, 6), '#a9853f', [px + 0.3, CHAO + 0.015, pz + 0.2], [0, 1, 0], [0.5, 0.12, 1])

  // bebedouro com galão
  const bx = 3.05, bz = -2.75
  m.add(caixa(0.36, 0.9, 0.36, 0.05), '#f1ead8', [bx, CHAO + 0.45, bz]).add(caixa(0.28, 0.2, 0.04, 0.015), '#5d6b70', [bx, CHAO + 0.66, bz + 0.18]).add(cilindro(0.1, 0.13, 0.06), '#d9d0ba', [bx, CHAO + 0.92, bz])
  m.add(caixa(0.05, 0.06, 0.08, 0.012), '#2f7fb5', [bx - 0.07, CHAO + 0.72, bz + 0.22]).add(caixa(0.05, 0.06, 0.08, 0.012), '#d8322a', [bx + 0.07, CHAO + 0.72, bz + 0.22])
  const galao = (a: readonly (readonly [number, number])[]) => new LatheGeometry(a.map(([x, y]) => new Vector2(x, y)), 18)
  m.add(galao([[0, 0], [0.06, 0], [0.07, 0.06], [0.16, 0.13], [0.165, 0.2]]), '#4f9fce', [bx, CHAO + 0.95, bz]).add(galao([[0.165, 0.2], [0.165, 0.26], [0.15, 0.28], [0.165, 0.3], [0.16, 0.43], [0.12, 0.48], [0, 0.49]]), '#a9d8ee', [bx, CHAO + 0.95, bz])

  // balde e rolo da pintura abandonada
  m.add(cilindro(0.16, 0.13, 0.26), '#9aa7a5', [-3.45, CHAO + 0.13, -3.2]).add(cilindro(0.145, 0.145, 0.02), '#7fa893', [-3.45, CHAO + 0.26, -3.2])
  m.add(cilindro(0.015, 0.015, 0.7, 8), madE, [-3.62, CHAO + 0.5, -3.2], [0, 0, 0.3]).add(cilindro(0.05, 0.05, 0.24, 12), '#8fb8a3', [-3.72, CHAO + 0.88, -3.2], [PI / 2, 0, 0])
  // pedestais com fita, fora do corredor do chefão
  for (const x of [1.75, 2.75]) m.add(cilindro(0.14, 0.17, 0.04), '#5c4a36', [x, CHAO + 0.02, -2.4]).add(cilindro(0.025, 0.025, 0.85, 10), '#d9a441', [x, CHAO + 0.45, -2.4]).add(esfera(0.05, 10, 8), '#ffc93c', [x, CHAO + 0.9, -2.4])
  m.add(caixa(1, 0.06, 0.012, 0.005), '#d8322a', [2.25, CHAO + 0.78, -2.4], [0, 0, 0.04])

  for (const z of JANELAS) { // molduras
    for (const y of [JY0, (JY0 + JY1) / 2, JY1]) m.add(caixa(0.12, 0.09, 2.1, 0.025), mad, [3.95, y, z])
    for (const d of [-1, -0.33, 0.33, 1]) m.add(caixa(0.12, JY1 - JY0, 0.08, 0.025), mad, [3.95, (JY0 + JY1) / 2, z + d])
    m.add(caixa(0.3, 0.07, 2.3, 0.03), madE, [3.87, JY0 - 0.06, z])
  }
  for (const z of [-3, -7, -11]) m.add(caixa(8, 0.18, 0.24, 0.04), '#e2d0a4', [0, TETO - 0.06, z])
  const pendura = (x: number, y: number, z: number) => m.add(cilindro(0.012, 0.012, TETO - y, 6), aco, [x, (TETO + y) / 2, z])
  for (const x of [-0.45, 0.45]) { pendura(LED[0] + x, LED[1] + 0.2, LED[2]); pendura(PLACA[0] + x, PLACA[1] + 0.3, PLACA[2] - 0.01) }
  pendura(0, 2.15, -5)
  m.add(caixa(1.2, 0.5, 0.14, 0.05), '#3b2d22', LED).add(caixa(0.8, 0.05, 0.05, 0.02), aco, [-3.6, RELOGIO[1], RELOGIO[2] - 0.05])
  m.add(cilindro(0.33, 0.33, 0.12, 28).rotateX(PI / 2), '#a83a2e', RELOGIO, [0, 0.3, 0])
  return m.fim()
}

export interface Sala extends Peca { atualizar(dt: number, t: number, calmo: boolean, atendidos: number, sexta: boolean): void; piscar(): void }
export function criarSala(): Sala {
  const g = new Group(), halo = texHalo(); g.name = 'sala'
  const por = (geo: BufferGeometry, mat: MeshBasicMaterial | MeshStandardMaterial, p: V3 = [0, 0, 0], sombra = false) => { const o = new Mesh(geo, mat); o.position.set(...p); o.receiveShadow = sombra; g.add(o); return o }

  por(plano(8, COMP, 0, 0, 4, 4).rotateX(-PI / 2), new MeshStandardMaterial({ map: texPiso(), roughness: 0.5 }), [0, CHAO, MEIO], true)
  const lado = (x: number) => plano(COMP, ALT, 0, 0, 8, ALT).rotateY(x < 0 ? PI / 2 : -PI / 2).translate(x, CHAO + ALT / 2, MEIO), lat = 4 - PORTA, topo = TETO - PORTA_ALTO
  por(mergeGeometries([
    lado(-4), lado(4),
    plano(lat, ALT, 0, 0, 8, ALT).translate(-4 + lat / 2, CHAO + ALT / 2, FUNDO), plano(lat, ALT, 4 + PORTA, 0, 8, ALT).translate(4 - lat / 2, CHAO + ALT / 2, FUNDO),
    plano(PORTA * 2, topo, lat, PORTA_ALTO - CHAO, 8, ALT).translate(0, PORTA_ALTO + topo / 2, FUNDO),
  ]), new MeshStandardMaterial({ map: texParede(), roughness: 0.9 }))
  const matV = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })
  por(mobilia(), matV, undefined, true)

  // cartazes tortos num só mesh, com atlas
  const cartazes: BufferGeometry[] = []
  const pregar = (i: number, w: number, h: number, torto: number, ry: number, p: V3) => {
    const c = new PlaneGeometry(w, h), uv = c.getAttribute('uv'), [u0, v0, u1, v1] = uvCartaz(i)
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * (u1 - u0), v0 + uv.getY(k) * (v1 - v0))
    cartazes.push(c.rotateZ(torto).rotateY(ry).translate(...p))
  }
  pregar(0, 1.05, 1.05, 0.07, PI / 2, [-3.97, 0.72, -5.95]); pregar(1, 1.05, 1.05, -0.05, PI / 2, [-3.97, 0.62, -7.3])
  pregar(2, 1.15, 1.15, 0.04, PI / 2, [-3.97, 0.75, -8.8]); pregar(4, 1.1, 1.1, -0.09, PI / 2, [-3.97, 0.66, -10.4])
  pregar(3, 0.9, 0.9, -0.08, -PI / 2, [3.97, 1.35, -5.3]); pregar(5, 1.5, 1.5, 0.06, 0, [-2.95, 0.7, FUNDO + 0.03]); pregar(6, 1.5, 1.5, -0.05, 0, [2.95, 0.7, FUNDO + 0.03])
  pregar(N_CARTAZES, 1.7, 0.85, 0.05, 0, PLACA); pregar(N_CARTAZES + 1, 1.7, 0.85, -0.03, 0, [0, 2.15, FUNDO + 0.05])
  por(mergeGeometries(cartazes), new MeshStandardMaterial({ map: texCartazes(), roughness: 0.85 }))

  let ctx: CanvasRenderingContext2D | null = null
  const texLed: CanvasTexture = tela(512, 192, c => { ctx = c; pintarSenha(c, 0) }), matLed = new MeshBasicMaterial({ map: texLed, toneMapped: false })
  por(new PlaneGeometry(1.08, 0.405), matLed, [LED[0], LED[1], LED[2] + 0.075])

  // relógio
  const rel = new Group(); rel.position.set(...RELOGIO); rel.rotation.y = 0.3; g.add(rel)
  const face = new Mesh(new CircleGeometry(0.29, 32), new MeshStandardMaterial({ map: texRelogio(), roughness: 0.5 })); face.position.z = 0.065; rel.add(face)
  const ponteiro = (l: number, e: number, c: string, z: number) => { const o = new Mesh(new Montador().add(caixa(e, l, 0.012, 0.005), c, [0, l / 2 - 0.03, 0]).fim(), matV); o.position.z = z; rel.add(o); return o }
  const hora = ponteiro(0.17, 0.03, '#2b2118', 0.075), minuto = ponteiro(0.25, 0.022, '#2b2118', 0.085), segundo = ponteiro(0.27, 0.01, '#d8322a', 0.095)

  const pas = new Montador().add(cilindro(0.14, 0.18, 0.16), '#8a5a34')
  for (let i = 0; i < 4; i++) { const a = i * PI / 2; pas.add(caixa(0.95, 0.03, 0.2, 0.012), '#a8693a', [Math.cos(a) * 0.62, 0, -Math.sin(a) * 0.62], [0.12, a, 0]) }
  const ventilador = por(pas.fim(), matV, [0, 2.15, -5])

  // luz fria: as boas dividem o mesh com as vidraças; as outras falham
  const tubos = (zs: readonly number[]) => zs.flatMap(z => [-1.7, 1.7].map(x => capsula(0.045, 1.5, 8).rotateZ(PI / 2).translate(x, TETO - 0.14, z)))
  const vidros = JANELAS.map(z => new PlaneGeometry(2, JY1 - JY0).rotateY(-PI / 2).translate(3.985, (JY0 + JY1) / 2, z))
  const ruim = new MeshBasicMaterial({ color: '#fff4d2' })
  por(mergeGeometries([...tubos([-5, -9.2]), ...vidros]), new MeshBasicMaterial({ color: '#ffe8b4' })); por(mergeGeometries(tubos([-2, -12.4])), ruim)
  por(new PlaneGeometry(24, 12), new MeshBasicMaterial({ map: texCeu(), fog: false }), [0, 3.5, FUNDO - 14])

  // brilhos: poucos e pequenos, para não pesar em sobreposição
  const luz = (map: CanvasTexture, color: string, opacity: number) => new MeshBasicMaterial({ map, color, opacity, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide })
  por(mergeGeometries([new PlaneGeometry(3.6, 3.2).translate(0, 0.2, FUNDO + 0.3), ...JANELAS.map(z => new PlaneGeometry(2.6, 2.2).rotateX(-PI / 2).translate(1.7, CHAO + 0.015, z + 0.5))]), luz(halo, '#ffc870', 0.36))
  const pos: number[] = [], uvs: number[] = []
  for (const z of JANELAS) {
    const A: V3 = [3.9, JY1, z - 1], B: V3 = [3.9, JY1, z + 1], C: V3 = [0.6, CHAO, z + 1.8], D: V3 = [0.6, CHAO, z - 0.4]
    pos.push(...A, ...D, ...C, ...A, ...C, ...B); uvs.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1)
  }
  const gf = new BufferGeometry(); gf.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); gf.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  const matFeixe = luz(texFeixe(), '#ffc766', 0.34); por(gf, matFeixe).renderOrder = 5

  // poeira dourada
  const N = 70, pp = new Float32Array(N * 3), r = sorteio(99), fase = new Float32Array(N)
  for (let i = 0; i < N; i++) { pp[i * 3] = -2 + r() * 5.5; pp[i * 3 + 1] = -0.4 + r() * 1.8; pp[i * 3 + 2] = -2.6 - r() * 8; fase[i] = r() * 6.28 }
  const gp = new BufferGeometry(), ap = new BufferAttribute(pp, 3); gp.setAttribute('position', ap)
  const poeira = new Points(gp, new PointsMaterial({ map: halo, color: '#ffdf9a', size: 0.035, transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false, fog: false })); poeira.frustumCulled = false; g.add(poeira)

  // paradas não precisam recalcular a matriz
  g.traverse(o => { if (o !== ventilador && o !== hora && o !== minuto && o !== segundo) { o.updateMatrix(); o.matrixAutoUpdate = false } })

  let ultimo = 0, espera = 0, flash = 0, min = 58
  return {
    objeto: g,
    piscar() { flash = 1 },
    atualizar(dt, t, calmo, atendidos, sexta) {
      espera -= dt
      if (espera <= 0 && atendidos !== ultimo && ctx) { ultimo = atendidos; espera = 0.1; pintarSenha(ctx, atendidos); texLed.needsUpdate = true }
      flash = Math.max(0, flash - dt * 4); matLed.color.setScalar(1 + (calmo ? 0.15 : 0.7) * flash)
      ventilador.rotation.y += dt * (calmo ? 0.5 : sexta ? 9 : 2.6)
      // o ponteiro dos segundos tenta, tenta, e volta; só a Sexta chega às 16h59
      const c = t % 1, tique = calmo ? 0 : c < 0.12 ? c / 0.12 : Math.max(0, 1 - (c - 0.12) * 5) * Math.cos((c - 0.12) * 40)
      segundo.rotation.z = -(59 / 60) * PI * 2 - tique * 0.1
      min += ((sexta ? 59 : 58) - min) * Math.min(1, dt * 5)
      minuto.rotation.z = -(min + tique * 0.05) / 60 * PI * 2; hora.rotation.z = -(4 + min / 60) / 12 * PI * 2
      const falha = calmo ? 0.9 : Math.sin(t * 1.7) + Math.sin(t * 4.3) > 1.55 ? 0.7 + 0.2 * Math.sin(t * 14) : 1
      ruim.color.setRGB(falha, falha * 0.9, falha * 0.68)
      matFeixe.opacity = 0.34 + 0.04 * Math.sin(t * 0.5)
      const v = calmo ? 0.25 : 1
      for (let i = 0; i < N; i++) {
        pp[i * 3] = pp[i * 3]! + Math.sin(t * 0.4 + fase[i]!) * 0.05 * dt * v
        const y = pp[i * 3 + 1]! - 0.03 * dt * v; pp[i * 3 + 1] = y < -0.6 ? 1.4 : y
      }
      ap.needsUpdate = true
    },
    liberar() { liberarTudo(g) },
  }
}
