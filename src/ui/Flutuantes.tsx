import { useEffect, useRef } from 'react'
import { fmt } from '../game/engine.ts'
import { on } from '../game/bus.ts'
import type { Poder } from '../game/types.ts'
import { QUALITY_LINES } from '../content/texts.ts'
import { semMovimento, sorteia } from './util.ts'

const SIMBOLO: Record<Poder, string> = { raio: '⚡', gigante: '☄️', chuva: '🌧️', aviao: '✈️', caramelo: '🐕', caixa: '🏃', pamonha: '🌽', ovni: '🛸', digital: '📱', feriado: '🏖️', buraco: '🕳️', decreto: '📜' }
/** Só os poderes raros gritam, do mais raro ao mais comum; os outros entram como símbolo. */
const GRITO: [Poder, string][] = [['buraco', 'ENGOLIDOS!'], ['feriado', 'É FERIADO!'], ['digital', 'BAIXOU O APP!'], ['ovni', 'ABDUZIDOS!'], ['gigante', 'DO CÉU!'], ['pamonha', 'OLHA A PAMONHA!'], ['caixa', 'ABRIU OUTRO!'], ['caramelo', 'AU! DEFERIDO!']]
/** Poderes da mesma batida viram uma linha só; os da batida seguinte trocam a linha, sem somar. */
const JUNTA_MS = 40, SEGUE_MS = 1000
const RAPIDO_MS = 450, FALA_MS = 1800
const base = 'translate(-50%,-50%)'

function anima(el: HTMLElement, novo: boolean, ms: number, giro = 0) {
  el.getAnimations().forEach(a => a.cancel())
  const parado = `${base} rotate(${giro}deg)`
  el.animate(semMovimento()
    ? [{ opacity: 1, transform: base }, { opacity: 1, transform: base, offset: 0.75 }, { opacity: 0, transform: base }]
    : [{ opacity: novo ? 0 : 1, transform: `${base} scale(${novo ? 1.8 : 1.1}) rotate(${giro}deg)` }, { opacity: 1, transform: parado, offset: 0.14 }, { opacity: 1, transform: `${base} translateY(-14px) rotate(${giro}deg)`, offset: 0.72 }, { opacity: 0, transform: `${base} translateY(-46px) rotate(${giro}deg)` }],
    { duration: ms, easing: 'ease-out' })
}

/** Duas linhas fixas: o ganho da vez e os poderes da vez. A leva da fila, no HUD, é a estrela; aqui nada compete com ela. */
export default function Flutuantes() {
  const ganho = useRef<HTMLDivElement>(null), poderes = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let antes = 0, falou = 0, frase = ''
    const carimbada = on('impact', p => {
      const el = ganho.current; if (!el) return
      // O número é sempre o ganho desta batida. Clicando rápido, só a palavra descansa e volta de tempos em tempos.
      const agora = performance.now(), segue = agora - antes < RAPIDO_MS, fala = !segue || agora - falou > FALA_MS; antes = agora
      if (fala) { falou = agora; el.children[0]!.textContent = frase = sorteia(QUALITY_LINES[p.crit ? 'critico' : p.quality].filter(f => f !== frase)) ?? ''; el.className = `flutua ganho q-${p.quality} r-${p.rarity}${p.crit ? ' critico' : ''}` }
      else if (agora - falou > 700) { el.children[0]!.textContent = ''; el.className = 'flutua ganho veloz' }
      el.children[1]!.textContent = p.gain > 0 ? `+${fmt(p.gain)} 🥟` : ''
      anima(el, fala, p.crit && fala ? 1500 : 1000, fala ? (Math.random() - 0.5) * 8 : 0)
    })
    const conta = new Map<Poder, number>(); let ultimo = 0, gente = 0, moedas = 0
    const poder = on('poder', p => {
      const el = poderes.current; if (!el) return
      const agora = performance.now(), novo = agora - ultimo > SEGUE_MS
      if (agora - ultimo > JUNTA_MS) { conta.clear(); gente = moedas = 0 }
      ultimo = agora
      conta.set(p.id, (conta.get(p.id) ?? 0) + 1); gente += p.people; moedas += p.gain
      el.children[0]!.textContent = GRITO.find(([id]) => conta.has(id))?.[1] ?? ''
      const nomes = [...conta].slice(-4).map(([id, n]) => SIMBOLO[id] + (n > 1 ? `×${n}` : '')).join(' ')
      el.children[1]!.textContent = `${nomes} ${gente > 0 ? `−${fmt(gente)}` : `+${fmt(moedas)} 🥟`}`
      anima(el, novo, 1300)
    })
    return () => { poder(); carimbada() }
  }, [])
  return <div className="flutuantes" aria-hidden="true">
    <div className="flutua poderes" ref={poderes}><b /><span /></div>
    <div className="flutua ganho" ref={ganho}><b /><span /></div>
  </div>
}
