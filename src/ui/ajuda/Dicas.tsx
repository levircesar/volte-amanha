import { useEffect, useState } from 'react'
import { AUTO, PODERES, bloqueado, falta, isUnlocked, live, ramosCompletos, upgradeCost, useGame, type State } from '../../game/engine.ts'
import { on } from '../../game/bus.ts'
import { UPGRADES } from '../../content/upgrades.ts'
import { DICAS, type DicaId } from '../../content/ajuda.ts'
import { RAMOS } from '../arvore/base.ts'
import './ajuda.css'

const CHAVE = 'volte-amanha-dicas'
const PASSO = 250, DURA = 7000, RESPIRO = 6000
/** Menos que isso na tela não deu para ler: a dica pode voltar. */
const LIDA = 1500
/** A HUD ensina as primeiras carimbadas; as dicas esperam. */
const APRENDIZ = 6

const vistas = new Set<string>()
function lembrar() { try { const d: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]'); if (Array.isArray(d)) d.forEach(x => vistas.add(String(x))) } catch { /* sem armazenamento: vale só nesta visita */ } }
function anotar(id: DicaId) { vistas.add(id); try { localStorage.setItem(CHAVE, JSON.stringify([...vistas])) } catch { /* idem */ } }

interface Ctx { s: State; parado: number; segurando: number; cedo: boolean; cada: number }
interface Regra { id: DicaId; quando: (c: Ctx) => boolean; /** a pessoa já fez, ou a dica perdeu o sentido */ fim: (c: Ctx) => boolean }

const temEquipe = (s: State) => UPGRADES.some(u => u.branch === 'equipe' && (s.levels[u.id] ?? 0) > 0)
const carreiraAberta = (s: State) => UPGRADES.some(u => u.excl === 'carreira' && !s.levels[u.id] && isUnlocked(u, s.levels) && !bloqueado(u, s.levels) && s.coins >= upgradeCost(u, 0))
/** Ramo em que uma única melhoria ainda não está no máximo. Quem decide o que é completo é o motor. */
let deNiveis: State['levels'] | null = null, quaseRamo = ''
function ramoQuase(levels: State['levels']): string {
  if (levels === deNiveis) return quaseRamo
  deNiveis = levels; quaseRamo = ''
  const prontos = ramosCompletos(levels)
  for (const u of UPGRADES) {
    if (prontos.includes(u.branch) || (levels[u.id] ?? 0) >= u.max || !ramosCompletos({ ...levels, [u.id]: u.max }).includes(u.branch)) continue
    quaseRamo = RAMOS[u.branch].nome; break
  }
  return quaseRamo
}

const REGRAS: Regra[] = [
  { id: 'chefe', quando: c => !!c.s.boss, fim: c => !c.s.boss },
  { id: 'sexta', quando: c => c.s.event?.kind === 'sexta', fim: c => c.s.event?.kind !== 'sexta' },
  { id: 'sistema', quando: c => c.s.event?.kind === 'sistema', fim: c => c.s.event?.kind !== 'sistema' || c.s.event.hits > 1 },
  { id: 'caramelo', quando: c => c.s.event?.kind === 'caramelo', fim: c => c.s.event?.kind !== 'caramelo' },
  ...(['furafila', 'ventania', 'telefone'] as const).map((id): Regra => ({ id, quando: c => c.s.event?.kind === id, fim: c => c.s.event?.kind !== id || c.s.event.hits > 1 })),
  { id: 'segurar', quando: c => !!c.s.levels.dedo, fim: c => c.segurando > 1200 },
  { id: 'lados', quando: c => temEquipe(c.s) && c.s.olhar === 0, fim: c => c.s.olhar !== 0 },
  { id: 'poder', quando: c => c.cada > 0, fim: () => false },
  { id: 'carreira', quando: c => carreiraAberta(c.s), fim: c => c.s.treeOpen || !carreiraAberta(c.s) },
  { id: 'ramo', quando: c => !!ramoQuase(c.s.levels), fim: c => !ramoQuase(c.s.levels) },
  { id: 'recarregar', quando: c => !c.cedo && !c.s.levels[AUTO.tinta] && c.s.tinta > 0 && c.s.tinta <= c.s.stats.inkMax * 0.34, fim: c => c.cedo || !!falta(c.s) || !!c.s.levels[AUTO.tinta] },
  { id: 'parada', quando: c => temEquipe(c.s) && c.parado > 8000, fim: c => c.parado < 1000 },
]
const DO_EVENTO: DicaId[] = ['sexta', 'sistema', 'caramelo', 'furafila', 'ventania', 'telefone']

/** Dicas de primeira vez, mostradas durante o jogo: uma por vez, cada uma só uma vez por navegador. */
export function Dicas() {
  const [dica, setDica] = useState<{ id: DicaId; texto: string } | null>(null)
  useEffect(() => {
    lembrar()
    let atual: Regra | null = null, desde = 0, livreEm = 0
    let carimbou = performance.now(), soltou = carimbou, cedo = false, cada = 0
    const solta = (e: Event) => { if (!(e instanceof KeyboardEvent) || e.code === 'Space') soltou = performance.now() }
    const fora = [
      on('impact', () => { carimbou = performance.now() }),
      on('recarga', t => { if (useGame.getState()[t] > 0) cedo = true }),
      on('poder', p => { const r = PODERES[p.id]; if (r && !r.ganho && p.people > 0) cada = r.cada }), // só os que esvaziam a fila
    ]
    addEventListener('pointerup', solta); addEventListener('keyup', solta)
    const relogio = setInterval(() => {
      const s = useGame.getState(), agora = performance.now()
      const jogando = s.started && !s.treeOpen && !s.ended
      if (!jogando) carimbou = agora
      if (!live.held) soltou = agora
      const c: Ctx = { s, parado: agora - carimbou, segurando: agora - soltou, cedo, cada }
      const cabe = (id: DicaId) => jogando && s.stamps >= APRENDIZ && (s.boss ? id === 'chefe' : s.event ? DO_EVENTO.includes(id) : true)
      if (atual) {
        const feita = atual.fim(c), tempo = agora - desde
        if (!feita && cabe(atual.id) && tempo < DURA) return
        if (feita || tempo >= LIDA) anotar(atual.id)
        atual = null; livreEm = agora + RESPIRO; setDica(null); return
      }
      const semInsumo = falta(s)
      if (semInsumo && !s.levels[AUTO[semInsumo]]) return // a HUD está ensinando a recarregar
      // evento e chefão têm hora marcada; o resto respira entre uma dica e outra
      const nova = REGRAS.find(r => !vistas.has(r.id) && cabe(r.id) && (agora >= livreEm || !!s.boss || !!s.event) && r.quando(c) && !r.fim(c))
      if (!nova) return
      atual = nova; desde = agora
      setDica({ id: nova.id, texto: DICAS[nova.id]({ teclado: matchMedia('(pointer: fine)').matches, cada, ramo: ramoQuase(s.levels) }) })
    }, PASSO)
    return () => {
      clearInterval(relogio); fora.forEach(f => f()); removeEventListener('pointerup', solta); removeEventListener('keyup', solta)
      if (atual && performance.now() - desde >= LIDA) anotar(atual.id)
    }
  }, [])
  return <div className="aj-dicas" role="status">{dica && <p key={dica.id} className="aj-dica"><span aria-hidden="true">💡</span>{dica.texto}</p>}</div>
}
