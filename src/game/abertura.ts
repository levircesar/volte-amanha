/** Compasso do prólogo, em segundos. Cena, legendas e sons leem daqui. */
export const ABERTURA_FIM = 21.6, LOTOU = 18.9
export interface Cena { em: number; texto: string; sub?: string; remate?: boolean }
export const CENAS: Cena[] = [
  { em: 0.7, texto: 'Onze anos estudando. Você passou no concurso!' },
  { em: 4, texto: 'Só carimbar papel. Hoje vai ser tranquilo.' },
  { em: 7.7, texto: '“Bom dia! Pode chegar, está vazio.”' },
  { em: 10.7, texto: '“Mais um? Que dia movimentado!”' },
  { em: 13.1, texto: '“Ué… é excursão?”' },
  { em: 15.6, texto: '“Gente, calma! É uma fila só!”' },
  { em: LOTOU, texto: 'FILA: 1.000.000', sub: 'Funcionários: você.', remate: true },
]
/** Quanto a pessoa do lugar i já andou da porta até o lugar dela: 0 = ainda não entrou, 1 = chegou. */
export function entrada(i: number, t: number): number {
  const [comeca, dura] = i < 1 ? [4.7, 3] : i < 2 ? [8.3, 2.4] : i < 14 ? [11.3 + (i - 2) * 0.2, 2] : [13.7 + (i - 14) * 0.03, 1.8]
  return Math.min(1, Math.max(0, (t - comeca) / dura))
}
