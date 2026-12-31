export type Quality = 'falhou' | 'ok' | 'perfeito' | 'torto'
export type Rarity = 'comum' | 'urgente' | 'raro' | 'dourado' | 'amaldicoado'
export type Branch = 'fila' | 'dinheiro' | 'braco' | 'papel' | 'tinta' | 'equipe' | 'jeitinho' | 'cafe' | 'sistema' | 'expediente'

/** Stats: valor final = (base + soma dos add) * produto dos mul. Bases em BASE_STATS (engine.ts). */
export type Stat =
  | 'chargeSpeed'    // 1 = o braço sobe em 1.3s
  | 'cooldownSpeed'  // 1 = 0.4s até o próximo papel
  | 'value'          // multiplicador de ganho
  | 'perfectBonus'   // 3 = perfeita paga 3x
  | 'perfectWindow'  // 0.08 = quanto antes do topo o verde acende, em carga
  | 'comboStep'      // 0.1 = +10% por combo
  | 'comboCap'       // 10 = combo máximo que conta
  | 'critChance'     // 0..1
  | 'critMult'       // 5
  | 'people'         // 1 = pessoas atendidas por carimbada
  | 'autoRate'       // 0 = pessoas/segundo atendidas pela equipe, só enquanto o jogador carimba
  | 'luck'           // 1 = multiplica chance de documentos não comuns
  | 'ricochet'       // 0 = quantos papéis extras o carimbo atinge (cada um: 50% do ganho e pessoas)
  | 'frenzyTime'     // 12 = segundos que as 16h59 duram, no fim de todo dia
  | 'eventRate'      // 1 = frequência de eventos
  | 'queuePower'     // 1 = força dos poderes que esvaziam a fila
  | 'inkMax'         // 12 = carimbadas por molhada
  | 'inkSpeed'       // 1 = molhar leva RECARGA_SECONDS
  | 'freshStamps'    // 3 = carimbadas em dobro depois de molhar
  | 'paperMax'       // 16 = carimbadas por maço
  | 'paperSpeed'     // 1 = pegar um maço leva RECARGA_SECONDS
  | 'packPrize'      // 1 = força do prêmio de cada maço que acaba (só com o Maço Premiado)
  | 'bossQuestions'  // 1 = quantas perguntas o Seu Osvaldo traz (0.5 = metade)
  | 'bossExit'       // 1 = pressa dele para largar o guichê (2 = sai na metade do tempo)
  | 'bossHelp'       // 0 = parte das perguntas que a equipe responde sozinha, por segundo
  | 'dayPay'         // 1 = prêmio por dia fechado (PREMIO_DIA carimbadas típicas)
  | 'morning'        // 0 = ganho a mais das 8h às 12h (0.1 = +10%)
  | 'lunch'          // 0 = ganho a mais das 12h às 13h
  | 'seniority'      // 0 = ganho a mais por dia de casa, até DIAS_DE_CASA

export interface Effect { stat: Stat; op: 'add' | 'mul'; value: number } // aplicado por nível (mul: value^nível)
export interface Upgrade {
  id: string; name: string; joke: string; icon: string // icon = 1 emoji
  branch: Branch
  x: number; y: number        // posição na árvore, em células; raiz em 0,0 e os ramos descem
  requires: string[]          // basta UM dos pré-requisitos ter nível >= 1; [] = raiz
  max: number; cost: number; growth: number // custo = cost * growth^nível
  effects: Effect[]
  special?: string            // regra nova que não é número (ex.: segurar carimba sozinho)
  excl?: string               // escolha única: comprar um do grupo bloqueia os outros
  big?: boolean               // nó que muda a jogada; aparece maior
}
export interface Visitor { id: string; name: string; lines: string[]; skin: string; shirt: string; hair: string; prop?: 'cadeira' | 'bolo' | 'pasta' | 'xerox' | 'oculos' | 'bone' } // cores hex
export interface DocTemplate { title: string; body: string; rarity: Rarity }
export interface Doc extends DocTemplate { key: number; protocol: string; visitor: Visitor; line: string }
/** Poderes comprados que disparam sozinhos durante as carimbadas. */
export type Poder = 'raio' | 'gigante' | 'chuva' | 'aviao' | 'caramelo' | 'caixa' | 'pamonha' | 'ovni' | 'digital' | 'feriado' | 'buraco' | 'decreto'
export type Insumo = 'tinta' | 'papel'
export type EventKind = 'sexta' | 'sistema' | 'caramelo' | 'furafila' | 'ventania' | 'telefone'
export interface ActiveEvent { kind: EventKind; left: number; total: number; hits: number; need: number }
export interface Boss { hp: number; max: number; /** perguntas que a equipe poupou ou respondeu */ equipe: number; left: number; total: number; question: string }

export interface GameEvents {
  charge: undefined                      // o braço começou a subir sozinho
  nudge: undefined                       // clique que só apressou o braço
  impact: { quality: Quality; gain: number; people: number; /** gente do clique somada à da equipe; 0 com a fila travada */ total: number; crit: boolean; combo: number; rarity: Rarity; ricochet: number; doc: Doc }
  newDoc: Doc
  recarga: Insumo                        // começou a molhar o carimbo ou a pegar um maço
  faltou: Insumo                         // tentou carimbar sem tinta ou sem papel
  encosta: Insumo                        // o carimbo bateu na almofada / o maço bateu na mesa
  recarregou: { tipo: Insumo; auto: boolean; premio: number }
  poder: { id: Poder; people: number; gain: number }
  buy: { upgrade: Upgrade; level: number }
  premio: { gain: number }
  chegou: { upgrade: Upgrade; mais: number } // melhoria apareceu na sala
  denied: undefined                      // tentou comprar sem dinheiro
  eventStart: EventKind
  eventEnd: { kind: EventKind; won: boolean; gain: number; people: number }
  eventHit: { kind: EventKind; hits: number; need: number } // acertou um alvo de fura-fila, ventania ou telefone
  systemHit: { hits: number; need: number }
  bossStart: undefined
  bossHit: { damage: number; hp: number; question: string; /** quem respondeu foi a equipe */ ajuda?: boolean }
  bossEnd: { won: boolean; gain: number }
  milestone: { served: number; text: string }
  fimDia: { dia: number; gain: number }  // deu 17h: o expediente fechou
  diaNovo: number                        // amanheceu o dia n
  demoEnd: undefined
  carimboFinal: undefined                // o “VOLTE AMANHÃ” bateu na tela
  abertura: number                       // entrou a legenda n do prólogo
  ui: 'click' | 'open' | 'close'
}
