import { useGame } from '../game/engine.ts'
/** Espiada automática depois de comprar: lado e segundos que faltam. */
export const espiada = { lado: 0 as -1 | 0 | 1, falta: 0, idade: 0 }
export const ladoAtual = () => espiada.falta > 0 ? espiada.lado : useGame.getState().olhar
