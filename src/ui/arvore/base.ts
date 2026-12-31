import type { Branch, Upgrade } from '../../game/types.ts'
import { ORDEM, UPGRADES, centroRamo } from '../../content/upgrades.ts'
import { descontoDoFoco, isUnlocked, ramosCompletos } from '../../game/engine.ts'

export const POR_ID = new Map(UPGRADES.map(u => [u.id, u]))
export const CELULA_X = 186, CELULA_Y = 186
/** Centro do selo em relação ao centro da ficha: é onde os fios chegam e o carimbo bate. */
export const SELO_Y = -29
/** Meia largura/altura da ficha, em px do mundo (precisa bater com arvore.css). */
export const meio = (u: Upgrade) => u.big ? { w: 86, h: 88 } : { w: 86, h: 80 }
/** Espaço, em células, entre a placa do ramo e a primeira melhoria: é onde fica o botão da especialidade. */
export const DESCE = 0.34
export const pos = (u: Upgrade) => ({ x: u.x * CELULA_X, y: (u.y + (u.requires.length ? DESCE : 0)) * CELULA_Y })

/** Cores com contraste AA para texto branco. */
export const RAMOS: Record<Branch, { nome: string; cor: string; icone: string; /** o que o ramo faz, na placa da coluna */ diz: string }> = {
  fila: { nome: 'Fila', cor: '#1b7a3a', icone: '👥', diz: 'Mais gente por carimbada' },
  dinheiro: { nome: 'Dinheiro', cor: '#94600a', icone: '💰', diz: 'Mais coxinhas por pessoa' },
  braco: { nome: 'Braço', cor: '#b3261e', icone: '💪', diz: 'Carimbar mais rápido' },
  tinta: { nome: 'Tinta', cor: '#24469c', icone: '🖋️', diz: 'O verde paga mais' },
  papel: { nome: 'Papel', cor: '#4d5a66', icone: '📄', diz: 'Maço maior e premiado' },
  equipe: { nome: 'Equipe', cor: '#a5316f', icone: '🧑‍💻', diz: 'Contrate e promova' },
  jeitinho: { nome: 'Jeitinho', cor: '#6f3b95', icone: '🤝', diz: 'Sorte e crítico' },
  cafe: { nome: 'Café', cor: '#7a4519', icone: '☕', diz: 'Combo e 16h59 mais longas' },
  sistema: { nome: 'Sistema', cor: '#1f5f73', icone: '🖥️', diz: 'Poderes mais fortes' },
  expediente: { nome: 'Expediente', cor: '#5b4a9c', icone: '🕗', diz: 'O que o tempo paga' },
}

/** A faixa de cada ramo, em px do mundo: da placa até a última melhoria. */
export const FAIXAS = ORDEM.map(b => {
  const ys = UPGRADES.filter(u => u.branch === b && u.requires.length).map(u => u.y)
  return { b, x: centroRamo(b) * CELULA_X, l: CELULA_X * 2.08, y0: CELULA_Y * 0.72, y1: (Math.max(...ys) + DESCE + 0.98) * CELULA_Y }
})

export type Levels = Record<string, number>
export interface Visivel { u: Upgrade; aberto: boolean }
/** A árvore inteira, desde o começo: `aberto` diz o que já pode ser comprado; o resto aparece apagado. */
export function visiveis(levels: Levels): Visivel[] {
  return UPGRADES.map(u => ({ u, aberto: (levels[u.id] ?? 0) > 0 || isUnlocked(u, levels) }))
}

/** Última compra da sessão: é onde a árvore abre. */
export const memoria = { ultimo: null as string | null }
export const nodoInicial = (levels: Levels): Upgrade | undefined => {
  const u = memoria.ultimo ? POR_ID.get(memoria.ultimo) : undefined
  return u && levels[u.id] ? u : UPGRADES.find(x => !x.requires.length) ?? UPGRADES[0]
}
/** Quantas melhorias do ramo estão no máximo. Mesma conta de `ramosCompletos`: carreiras e o Decreto ficam de fora. */
export function progressoRamo(b: Branch, levels: Levels) {
  const us = UPGRADES.filter(u => u.branch === b && !u.excl && u.id !== 'decreto')
  return { feitas: us.filter(u => (levels[u.id] ?? 0) >= u.max).length, total: us.length, completo: ramosCompletos(levels).includes(b) }
}
/** Desconto da especialidade neste ramo, em %. */
export const descontoRamo = (b: Branch, levels: Levels) => Math.floor(descontoDoFoco(b, levels) * 100 + 1e-6)
/** Escolha única: as outras do mesmo grupo e, se já houver, a escolhida. */
export const rivais = (u: Upgrade) => u.excl ? UPGRADES.filter(o => o !== u && o.excl === u.excl) : []
export const escolhida = (u: Upgrade, levels: Levels) => rivais(u).find(o => (levels[o.id] ?? 0) > 0)
export const semPrefixo = (nome: string) => nome.replace(/^Cargo: /, '')
export const poucoMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches
