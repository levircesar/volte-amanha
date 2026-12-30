import { BoxGeometry, CircleGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, Vector2 } from 'three'
import type { BufferGeometry } from 'three'
import { CHAO, Montador, caixa, capsula, cilindro, esfera, liberarTudo, sorteio } from './geo.ts'
import type { Peca } from './geo.ts'
import { visitanteDaSenha } from '../../game/engine.ts'
import { entrada } from '../../game/abertura.ts'
import { DETALHADOS, lugar, lugaresMax } from './caminho.ts'
import type { Ponto } from './caminho.ts'
import { TODOS, malhaAcessorio, tem } from './acessorios.ts'
import type { Acessorio } from './acessorios.ts'
import { texHalo } from './texturas.ts'

/** Os primeiros têm corpo inteiro; os demais ficam na névoa, com poucos polígonos e 1 quadro em 4. */
const VARIANTES = 3, POR = 26, N = POR * VARIANTES, LONGE = Math.max(0, Math.min(150, lugaresMax - DETALHADOS - N - 8))
const CAMISA = 1, PELE = 2, CABELO = 3, CALCA = 4
const CAMISAS = ['#e2567a', '#3f8fc4', '#ffc93c', '#5fae72', '#e0672f', '#8a63b8', '#f3e6c8', '#d8322a', '#2f9c95', '#24469c', '#f09ab0', '#a5c24a']
const PELES = ['#f2c9a1', '#e0a878', '#c98b5c', '#a96a42', '#7d4a2d', '#5a3422'], CABELOS = ['#2b2118', '#4a2f1d', '#7a4a26', '#d9d3c7', '#b5753a', '#1c1a1e', '#a9a39a']
const CALCAS = ['#34507a', '#4a4038', '#6b5a45', '#2f3d4d', '#7a5648', '#55704f']
const PI = Math.PI

/** Pessoa simples de ~1,65 m; branco = pintado pela cor da instância. */
function pessoa(tipo: number): BufferGeometry {
  const m = new Montador(true), b = '#ffffff'
  const perfil = tipo === 1 ? [[0.02, 0.5], [0.24, 0.5], [0.23, 0.7], [0.24, 0.9], [0.19, 1.08], [0.08, 1.17], [0, 1.18]] : [[0.02, 0.52], [0.21, 0.52], [0.25, 0.72], [0.24, 0.92], [0.2, 1.08], [0.08, 1.17], [0, 1.18]]
  m.add(new LatheGeometry(perfil.map(([x, y]) => new Vector2(x, y)), 10), b, [0, 0, 0], [0, 0, 0], [1, 1, 0.82], CAMISA)
  if (tipo === 1) m.add(cilindro(0.22, 0.31, 0.4, 10), b, [0, 0.4, 0], [0, 0, 0], [1, 1, 0.85], CALCA)
  for (const l of [-1, 1]) {
    m.add(cilindro(0.09, 0.075, 0.5, 6), b, [l * 0.11, 0.3, 0], [0, 0, 0], [1, 1, 1], tipo === 1 ? PELE : CALCA).add(new BoxGeometry(0.14, 0.09, 0.25), '#3a2c22', [l * 0.11, 0.045, 0.04])
    m.add(capsula(0.062, 0.34, 6), b, [l * 0.28, 0.87, 0.03], [-0.15, 0, l * 0.16], [1, 1, 1], CAMISA).add(esfera(0.07, 6, 4), b, [l * 0.32, 0.62, 0.07], [0, 0, 0], [1, 1, 1], PELE)
    m.add(esfera(0.03, 5, 4), '#1e1714', [l * 0.085, 1.42, 0.222])
  }
  m.add(esfera(0.24, 12, 8), b, [0, 1.39, 0], [0, 0, 0], [1, 1.02, 0.96], PELE).add(esfera(0.035, 5, 4), '#efc9b8', [0, 1.36, 0.24], [0, 0, 0], [1, 1, 1], PELE)
  if (tipo === 2) { // boné e mochila
    m.add(new SphereGeometry(0.255, 12, 5, 0, PI * 2, 0, PI * 0.46), b, [0, 1.42, 0], [-0.1, 0, 0], [1, 1, 1], CALCA).add(cilindro(0.17, 0.17, 0.03, 10), b, [0, 1.47, 0.24], [0.12, 0, 0], [1, 1, 0.9], CALCA)
    m.add(caixa(0.32, 0.42, 0.18, 0.035), '#c9a05e', [0, 0.92, -0.26])
  } else {
    m.add(new SphereGeometry(0.258, 12, 6, 0, PI * 2, 0, PI * 0.5), b, [0, 1.41, -0.01], [-0.45, 0, 0], [1, 1, 1], CABELO)
    if (tipo === 1) m.add(capsula(0.15, 0.2, 8), b, [0, 1.25, -0.13], [0, 0, 0], [1.35, 1, 0.8], CABELO)
  }
  if (tipo === 0) m.add(caixa(0.2, 0.27, 0.012), '#fff8e4', [0.32, 0.7, 0.16], [-0.5, 0.2, 0]) // o documento
  return m.fim({ y0: 0, y1: 0.9, min: 0.62 })
}

/** Versão da névoa: silhueta e cores. */
function vulto(): BufferGeometry {
  const b = '#ffffff'
  return new Montador(true).add(cilindro(0.19, 0.25, 0.64, 6), b, [0, 0.84, 0], [0, 0, 0], [1, 1, 0.8], CAMISA).add(cilindro(0.2, 0.15, 0.52, 5), b, [0, 0.26, 0], [0, 0, 0], [1, 1, 0.8], CALCA)
    .add(esfera(0.24, 7, 5), b, [0, 1.39, 0], [0, 0, 0], [1, 1, 1], PELE).add(new SphereGeometry(0.262, 7, 3, 0, PI * 2, 0, PI * 0.5), b, [0, 1.41, -0.01], [-0.45, 0, 0], [1, 1, 1], CABELO).fim({ y0: 0, y1: 0.9, min: 0.62 })
}

/** Compartilhados pela multidão: a fila nasce cinza e ganha vida com as compras; arco: camisas arco-íris. */
const VIVO = { vida: { value: 0.2 }, arco: { value: 0 }, hora: { value: 0 } }
/** Uma malha, quatro cores por pessoa: evita um draw call por parte do corpo. */
function material() {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
  m.onBeforeCompile = s => {
    s.uniforms.uVida = VIVO.vida; s.uniforms.uArco = VIVO.arco; s.uniforms.uHora = VIVO.hora
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float parte;\nattribute vec3 iCamisa;\nattribute vec3 iPele;\nattribute vec3 iCabelo;\nattribute vec3 iCalca;\nuniform float uVida;\nuniform float uArco;\nuniform float uHora;\nvarying vec3 vTinta;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTinta = parte < 0.5 ? vec3(1.0) : parte < 1.5 ? iCamisa : parte < 2.5 ? iPele : parte < 3.5 ? iCabelo : iCalca;\nif (parte > 0.5 && parte < 1.5) vTinta = mix(vTinta, 0.5 + 0.5 * cos(6.2832 * (uHora * 0.25 + iCabelo.r * 3.0 + iCamisa.g * 2.0 + vec3(0.0, 0.33, 0.67))), uArco);\nfloat cinza = dot(vTinta, vec3(0.3, 0.55, 0.15));\nif (parte > 0.5) vTinta = mix(vec3(cinza) * vec3(0.95, 0.97, 1.0), vTinta, uVida);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTinta;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTinta;')
  }
  m.customProgramCacheKey = () => 'fila-multidao'
  return m
}

/** Jeitos cômicos de sair da fila sem ser atendido. */
export type Fuga = 'caixa' | 'pamonha' | 'ovni' | 'atendido'
/** Onde o disco voador para, em x e z. */
export const DISCO = { x: 0.25, z: -4.7 }
export interface Multidao extends Peca { /** a senha que está no guichê: a multidão anda junto com a frente */ chegar(senha: number): void; onda(): void; pulo(): void; vestir(l: Record<string, number>): void; fugir(tipo: Fuga, quantos?: number): void; atualizar(dt: number, t: number, calmo: boolean, recuo: number, corredor: number, /** relógio do prólogo; 99 = todos já entraram */ abertura?: number): void }
export function criarMultidao(senha0: number): Multidao {
  const g = new Group(); g.name = 'multidao'
  const r = sorteio(1234), c = new Color(), mat = material(), malhas: InstancedMesh[] = []
  const criar = (geo: BufferGeometry, n: number) => {
    for (const [nome, cores] of [['iCamisa', CAMISAS], ['iPele', PELES], ['iCabelo', CABELOS], ['iCalca', CALCAS]] as const) {
      const a = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) c.set(cores[Math.floor(r() * cores.length)]!).offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.06).toArray(a, i * 3)
      geo.setAttribute(nome, new InstancedBufferAttribute(a, 3))
    }
    const im = new InstancedMesh(geo, mat, n); im.frustumCulled = false; g.add(im)
    return im
  }
  for (let v = 0; v < VARIANTES; v++) malhas.push(criar(pessoa(v), POR))
  const vultos = criar(vulto(), LONGE)
  const sombras = new InstancedMesh(new CircleGeometry(0.4, 10).rotateX(-PI / 2), new MeshBasicMaterial({ map: texHalo(), color: '#2b1a0c', transparent: true, opacity: 0.5, depthWrite: false }), N)
  sombras.frustumCulled = false; g.add(sombras)

  const pos = new Float32Array(N), alt = new Float32Array(N), fase = new Float32Array(N), lx = new Float32Array(N), lz = new Float32Array(N), giro = new Float32Array(N)
  for (let j = 0; j < N; j++) { pos[j] = DETALHADOS + j; alt[j] = 0.92 + r() * 0.13; fase[j] = r() * 6.28; lx[j] = (r() - 0.5) * 0.06; lz[j] = (r() - 0.5) * 0.06; giro[j] = (r() - 0.5) * 0.24 }
  const pt: Ponto = { x: 0, z: 0, rumo: 0 }, ms = sombras.instanceMatrix.array
  const acess = {} as Record<Acessorio, InstancedMesh>, usa: (InstancedMesh | null)[][] = Array.from({ length: N }, () => [])
  for (const a of TODOS) g.add(acess[a] = malhaAcessorio(a, N))
  const fuga: (Fuga | null)[] = Array(N).fill(null), ft = new Float32Array(N), fx0 = new Float32Array(N), fz0 = new Float32Array(N), nasce = new Float32Array(N).fill(1)
  let festa = 0, vidaAlvo = 0.2
  let vez = senha0, cabeca = 0, frente = -1e3, susto = 0, quadro = -1

  const senhaDe = (j: number) => vez + DETALHADOS + (j - cabeca + N) % N
  /** Roupa, pele e cabelo de quem tem a senha: ao passar para a parte detalhada da fila, é a mesma pessoa. */
  const vestirSenha = (j: number) => {
    const s = visitanteDaSenha(senhaDe(j)), v = j % VARIANTES, k = Math.floor(j / VARIANTES) * 3, geo = malhas[v]!.geometry
    for (const [nome, cor] of [['iCamisa', s.shirt], ['iPele', s.skin], ['iCabelo', s.hair]] as const) { const at = geo.getAttribute(nome); c.set(cor).toArray(at.array, k); at.needsUpdate = true }
    usa[j] = senhaDe(j) % 7 === 3 ? gosto(Math.floor(senhaDe(j) / 7)) : []
  }
  /** Um enfeite por pessoa, e só em uma de cada sete: mais que isso a fila vira bagunça. */
  let enfeites: InstancedMesh[] = []
  const gosto = (n: number) => enfeites.length ? [enfeites[n % enfeites.length]!] : []

  /** Grava a matriz de uma pessoa: giro em Y, altura e uma leve inclinação. */
  const gravar = (a: { [n: number]: number }, k: number, rumo: number, h: number, sy: number, incl: number, x: number, y: number, z: number) => {
    const cs = Math.cos(rumo) * h, sn = Math.sin(rumo) * h
    a[k] = cs; a[k + 1] = 0; a[k + 2] = -sn; a[k + 3] = 0; a[k + 4] = incl; a[k + 5] = sy; a[k + 6] = 0; a[k + 7] = 0
    a[k + 8] = sn; a[k + 9] = 0; a[k + 10] = cs; a[k + 11] = 0; a[k + 12] = x; a[k + 13] = CHAO + y; a[k + 14] = z; a[k + 15] = 1
  }

  return {
    objeto: g,
    chegar(senha) {
      const n = senha - vez; vez = senha; if (!n) return
      if (n < 0 || n > 4) { for (let j = 0; j < N; j++) vestirSenha(j); return } // partida nova: troca a fila toda
      cabeca = (cabeca + n) % N; for (let i = 1; i <= n; i++) vestirSenha((cabeca - i + N) % N) // quem passou para a frente reaparece no fim, com outra senha
    },
    onda() { frente = -4 },
    pulo() { susto = 1 },
    vestir(l) {
      const niveis = Object.values(l).reduce((a, b) => a + b, 0)
      vidaAlvo = Math.min(1, 0.2 + niveis / 22); festa = tem(l, 'oculos') ? 1 : 0; VIVO.arco.value = l.arcoiris ? 0.85 : 0
      enfeites = TODOS.filter(a => tem(l, a)).map(a => acess[a])
      for (const a of TODOS) { acess[a].visible = tem(l, a); acess[a].instanceMatrix.array.fill(0); acess[a].instanceMatrix.needsUpdate = true }
      for (let j = 0; j < N; j++) vestirSenha(j)
    },
    fugir(tipo, quantos) {
      let n = quantos ?? (tipo === 'ovni' ? 6 : 14)
      for (let i = 0; i < 40 && n > 0; i++) {
        const j = (cabeca + 6 + i) % N
        if (fuga[j] || nasce[j]! < 1 || (i * 7 + cabeca) % 5 > 2 && tipo !== 'atendido') continue
        lugar(pos[j]!, 0, pt); fuga[j] = tipo; fx0[j] = pt.x + lx[j]!; fz0[j] = pt.z + lz[j]!; n--
        ft[j] = tipo === 'pamonha' ? -0.35 - (fx0[j]! + 3) * 0.13 : tipo === 'ovni' ? -0.35 - n * 0.08 : -Math.random() * (tipo === 'atendido' ? 0.12 : 0.3)
      }
    },
    atualizar(dt, t, calmo, recuo, corredor, abertura = 99) {
      const amp = calmo ? 0.3 : 1
      VIVO.hora.value = t; VIVO.vida.value += (vidaAlvo - VIVO.vida.value) * (1 - Math.exp(-dt * 1.5))
      quadro = (quadro + 1) % 4;
      if (frente > -100) { frente += dt * 42; if (frente > N + LONGE + 20) frente = -1e3 }
      susto = Math.max(0, susto - dt * 3.5)
      for (let j = 0; j < N; j++) {
        const ordem = (j - cabeca + N) % N, alvo = DETALHADOS + ordem
        let p = pos[j]!
        if (alvo - p > N / 2) p = alvo // foi atendido: volta para o fim da fila
        const falta = p - alvo
        p -= falta * (1 - Math.exp(-dt * 7 / (1 + alvo * 0.025))) // quem está atrás percebe depois
        pos[j] = p
        lugar(p + recuo, corredor, pt)
        const f = fase[j]!, solta = Math.min(1, ordem / 8), h = 1 + (alt[j]! - 1) * solta, o = (frente - alvo) / 7
        let y = Math.abs(Math.sin(p * PI)) * 0.06 * Math.min(1, falta * 4) * amp
        if (o > -1 && o < 1) y += (0.5 + 0.5 * Math.cos(o * PI)) * 0.2 * amp
        y += Math.sin(susto * PI) * 0.04 * amp * Math.max(0, 1 - alvo / 60)
        if (festa) y += Math.abs(Math.sin(t * 5 + alvo * 0.5)) * 0.04 * amp // a fila vira trenzinho de sexta
        const sy0 = h * (1 + Math.sin(t * 2 + f) * 0.012 * amp + y * 0.25), rumo0 = pt.rumo * 0.75 + giro[j]! * solta + Math.sin(t * 0.35 + f * 3) * 0.1 * amp
        let x = pt.x + lx[j]! * solta + festa * Math.sin(t * 2.5 + alvo * 0.5) * 0.07 * amp, z = pt.z + lz[j]! * solta, rumo = rumo0, tam = 1, incl = Math.sin(t * 0.8 + f) * 0.03 * amp
        const tipo = fuga[j]
        if (tipo) {
          const k = ft[j]! += dt
          x = fx0[j]!; z = fz0[j]!
          if (tipo === 'ovni') {
            const u = Math.min(1, Math.max(0, k) / 1.15), s = u * u * (3 - 2 * u)
            x += (DISCO.x - x) * s; z += (DISCO.z - z) * s; y = u * u * 1.7; rumo += k > 0 ? k * 7 : 0; incl = Math.sin(k * 9) * 0.25 * u; tam = 1 - Math.max(0, u - 0.7) / 0.32
            if (u >= 1) { fuga[j] = null; nasce[j] = 0 }
          } else {
            const d = tipo === 'caixa' ? -1 : 1, c = Math.max(0, k)
            if (k > -0.3) rumo = d * PI / 2
            x += d * c * c * (tipo === 'atendido' ? 8 : 4.6); y = c > 0 ? Math.abs(Math.sin(c * 13 + f)) * 0.16 * amp : Math.max(0, k + 0.3) * 0.5; incl = -d * Math.min(0.28, c)
            if (Math.abs(x) > 3.9) { fuga[j] = null; nasce[j] = 0 }
          }
        } else if (nasce[j]! < 1) { nasce[j] = Math.min(1, nasce[j]! + dt * 2.2); tam = Math.max(0, nasce[j]!) } // outra pessoa ocupa o lugar
        const k = entrada(alvo, abertura)
        if (k < 1) { // prólogo: entra pela porta do fundo e corre para o lugar
          const s = 1 - (1 - k) * (1 - k), dx = x - f * 0.25 + 0.8, dz = z + 13.5
          x = f * 0.25 - 0.8 + dx * s; z = -13.5 + dz * s; rumo = Math.atan2(dx, dz); y = Math.abs(Math.sin(k * 22 + f)) * 0.14 * amp; tam *= Math.min(1, k * 12)
        }
        const sy = sy0 * tam, q = ordem * 16, e = Math.max(0, 1 - y * 1.5) * tam, mm = malhas[j % VARIANTES]!.instanceMatrix.array, mk = Math.floor(j / VARIANTES) * 16
        gravar(mm, mk, rumo, h * tam, sy, incl, x, y, z)
        for (const a of enfeites) a.instanceMatrix.array[j * 16] = a.instanceMatrix.array[j * 16 + 5] = a.instanceMatrix.array[j * 16 + 10] = a.instanceMatrix.array[j * 16 + 8] = a.instanceMatrix.array[j * 16 + 2] = a.instanceMatrix.array[j * 16 + 4] = 0
        for (const a of usa[j]!) if (a) { const aa = a.instanceMatrix.array; for (let i = 0; i < 16; i++) aa[j * 16 + i] = mm[mk + i]! }
        ms[q] = e; ms[q + 5] = 1; ms[q + 10] = e; ms[q + 12] = x; ms[q + 13] = CHAO + 0.006; ms[q + 14] = z; ms[q + 15] = 1
      }
      if (quadro === 0) {
        for (let i = 0; i < LONGE; i++) {
          const j = i % N, s = DETALHADOS + N + i, h = alt[j]! * (abertura > 16.2 + i * 0.012 ? 1 : 0), o = (frente - s) / 7
          lugar(s + recuo, corredor, pt)
          gravar(vultos.instanceMatrix.array, i * 16, pt.rumo * 0.6 + giro[j]!, h, h, Math.sin(t * 0.8 + fase[j]!) * 0.03 * amp, pt.x + lx[j]!, o > -1 && o < 1 ? (0.5 + 0.5 * Math.cos(o * PI)) * 0.2 * amp : 0, pt.z + lz[j]!)
        }
        vultos.instanceMatrix.needsUpdate = true
      }
      for (let v = 0; v < VARIANTES; v++) malhas[v]!.instanceMatrix.needsUpdate = true
      for (const a of TODOS) if (acess[a].visible) acess[a].instanceMatrix.needsUpdate = true
      sombras.instanceMatrix.needsUpdate = true
    },
    liberar() { liberarTudo(g) },
  }
}
