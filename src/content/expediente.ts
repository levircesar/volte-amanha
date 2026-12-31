/** Textos do expediente: o fechamento das 17h, a manhã seguinte e o que os dias dizem no fim do jogo. */

/** Quem estava no guichê às 17h se despede. Duas por visitante, pelo `id` de visitors.ts. */
export const DESPEDIDAS: Record<string, readonly string[]> = {
  neide: ['“Guarda meu lugar. Eu guardo o seu.”', '“Amanhã eu trago a cadeira. E o tricô.”'],
  cleiton: ['“Tirei xerox da porta fechada, por garantia.”', '“Amanhã eu volto em três vias.”'],
  primo: ['“Meu primo vai saber disso. Amanhã.”', '“Fechou para todo mundo ou para mim também?”'],
  despachante: ['“Volto amanhã com outro processo e a mesma pasta.”', '“Conheço esse carimbo. Volte amanhã é clássico.”'],
  marlene: ['“Vou deixar o bolo aqui. Não olha para ele.”', '“Amanhã tem de cenoura. Se tiver sistema.”'],
  arlindo: ['“Amanhã venho pegar a segunda via de hoje.”', '“Já vim ontem. Vim anteontem. Venho amanhã.”'],
  jessica: ['“Até amanhã eu já mudei de foto.”', '“Eu nem pisquei e já são 17h?”'],
  wesley: ['“Deixo a entrega com o porteiro. O porteiro já foi.”', '“Tentativa de entrega número 48.”'],
  celia: ['“Amanhã quero todo mundo sentadinho em fila.”', '“Vou anotar: saiu antes do sinal.”'],
  juninho: ['“No meu órgão a gente fecha às 16h.”', '“Volto amanhã. Hoje eu também não trabalhei.”'],
  camila: ['“O casamento é amanhã. Eu venho de vestido.”', '“O padre espera. Ele também pegou senha.”'],
  bene: ['“Eu espero aqui mesmo, minha filha. Trouxe café.”', '“Amanhã? No meu tempo já era amanhã.”'],
  jorge: ['“Sem pressa. No sistema, eu já descansei.”', '“Volto amanhã. Se eu estiver vivo no cadastro.”'],
  rose: ['“Sobrou coxinha. Amanhã ela é de ontem.”', '“Fecha aí que eu fecho o isopor.”'],
}
export const DESPEDIDA_GERAL = ['“Mas eu era o próximo!”', '“Só faltava eu.”', '“Era rapidinho…”', '“Amanhã a senha vale?”'] as const

/** O recado que abre cada dia. Vai em ordem e recomeça. */
export const MANHAS = [
  'A fila dormiu aqui. Trouxe até pijama.', 'O café de ontem virou café de hoje.', 'Trocaram a lâmpada. Pela outra queimada.', 'Tem reunião sobre o excesso de reuniões.',
  'Hoje é sexta! Aguente até as 16h59.', 'Segunda-feira. Ninguém comenta.', 'O elevador voltou. Você está no térreo.', 'Acharam a chave do armário. Perderam o armário.',
  'O ar-condicionado escolheu um lado.', 'Sexta de novo! O relógio está sabendo.', 'A senha de ontem ainda vale. Infelizmente.', 'Dedetização remarcada. As baratas agradecem.',
  'Chegou grampeador novo. Sem grampo.', 'Já conhecem você pelo nome. O nome errado.', 'Mais uma sexta. Você já viu várias.',
] as const
export const manhaDoDia = (dia: number) => dia % 5 === 0 ? MANHAS[(dia / 5 - 1) % 3 * 5 + 4]! : MANHAS.filter((_, i) => i % 5 !== 4)[(dia - Math.floor(dia / 5) - 2 + 12) % 12]!

export interface Classe { id: 'suspeito' | 'exemplar' | 'patrimonio'; icone: string; nome: string; nota: string; ate: number; faixa: string; abre: readonly string[] }
/** O ramo escolhe o final; os dias escolhem como ele é contado. Nenhuma das três é castigo. */
export const CLASSES: readonly Classe[] = [
  { id: 'suspeito', icone: '⚡', nome: 'Suspeito de Eficiência', nota: 'Rápido demais. Abriram uma sindicância.', ate: 8, faixa: 'até 8 dias', abre: ['A sindicância chegou antes do café.', 'Ninguém acreditou. Pediram para refazer.', 'O RH acha que você é dois.'] },
  { id: 'exemplar', icone: '🎖️', nome: 'Servidor Exemplar', nota: 'No prazo. O prazo foi definido depois.', ate: 13, faixa: 'de 9 a 13 dias', abre: ['Dentro do prazo, que foi definido depois.', 'Sua foto foi para o mural. De costas.', 'Já sabem o seu nome. Quase.'] },
  { id: 'patrimonio', icone: '🏛️', nome: 'Patrimônio da Repartição', nota: 'Já tem plaqueta de tombamento nas costas.', ate: Infinity, faixa: '14 dias ou mais', abre: ['Já regam você junto com as plantas.', 'Você entrou no inventário, ao lado da cadeira.', 'O prédio foi construído em volta de você.'] },
]
export const classeDosDias = (dias: number) => CLASSES.find(c => dias <= c.ate)!
export const aberturaDoFim = (dias: number) => { const c = classeDosDias(dias); return `Dia ${dias}. ${c.abre[dias % c.abre.length]}` }
