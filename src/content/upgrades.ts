import type { Branch, Effect, Stat, Upgrade } from '../game/types.ts'

const add = (stat: Stat, value: number): Effect => ({ stat, op: 'add', value })
const mul = (stat: Stat, value: number): Effect => ({ stat, op: 'mul', value })
/** Ordem das colunas na árvore, da esquerda para a direita. Fila e Dinheiro ficam no meio, embaixo do Crachá. */
export const ORDEM: Branch[] = ['sistema', 'tinta', 'braco', 'fila', 'dinheiro', 'equipe', 'jeitinho', 'cafe']
/** Distância entre colunas, em células (cada ramo ocupa duas). */
export const PASSO_RAMO = 2.25
/** Centro da coluna de um ramo, em células. */
export const centroRamo = (b: Branch) => (ORDEM.indexOf(b) - (ORDEM.length - 1) / 2) * PASSO_RAMO
/** Nó: id, [lado, linha] (lado -1 esquerda, 0 meio, 1 direita; a linha cresce para baixo), pré-requisitos, ícone, nome, piada, [máx, custo, crescimento], efeitos, grande? */
const node = (branch: Branch) => (id: string, [lado, y]: [number, number], requires: string[], icon: string, name: string, joke: string, [max, cost, growth]: [number, number, number], effects: Effect[], big = false, special?: string, excl?: string): Upgrade =>
  ({ id, name, joke, icon, branch, x: id === 'raiz' ? 0 : centroRamo(branch) + lado / 2, y, requires, max, cost, growth, effects, ...(big ? { big } : {}), ...(special ? { special } : {}), ...(excl ? { excl } : {}) })
/** Ritmo do jogo num lugar só: quanto custa uma compra feita no minuto [m] de uma partida comum ([m, log10 do preço]). */
const RITMO: [number, number][] = [[0, 0.7], [0.5, 2.1], [1, 2.61], [2, 3.03], [3, 3.43], [4, 3.95], [5, 4.16], [6, 4.43], [8, 4.86], [10, 5.49], [12, 6.31], [15, 7.47], [18, 8.44], [22, 9.48], [26, 10.09], [30, 10.5], [35, 10.62], [40, 10.66], [45, 10.7], [50, 10.75], [55, 10.85], [60, 10.95]]
const preco = (m: number) => {
  const i = Math.max(1, RITMO.findIndex(p => p[0] >= m)), [a, x] = RITMO[i - 1]!, [b, y] = RITMO[i]!
  return 10 ** (x + (y - x) * (m - a) / (b - a))
}
const redondo = (v: number) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p }
/** [níveis, custo, crescimento] de uma melhoria pensada para o minuto `de` (primeiro nível) até o minuto `ate` (último). */
const aos = (max: number, de: number, ate = de): [number, number, number] => [max, redondo(preco(de)), max > 1 ? Math.round((preco(ate) / preco(de)) ** (1 / (max - 1)) * 100) / 100 : 1]
const F = node('fila'), D = node('dinheiro'), B = node('braco'), T = node('tinta'), E = node('equipe'), J = node('jeitinho'), C = node('cafe'), S = node('sistema')

// Cada ramo é uma coluna que desce: quanto mais embaixo, mais forte. Os ramos são independentes e cada um
// promete uma coisa só; ninguém precisa de um para usar o outro. `simulate.ts` confere (DONO). Só os cargos misturam.
export const UPGRADES: Upgrade[] = [
  B('raiz', [0, 0], [], '🪪', 'Crachá', 'A foto é de outra pessoa, mas agora é oficial.', [1, 5, 1], [add('value', 1)], true),
  // FILA: a única que aumenta a gente por carimbada. Cada linha soma mais que a de cima, até o Decreto
  F('punhado', [0, 2], ['raiz'], '📑', 'Punhado de Fichas', 'Pegou de monte. Ninguém contou, nem você.', aos(4, 1, 5.5), [add('people', 2)], true, 'Carimba mais fichas de uma vez só'),
  F('duplo', [-1, 3], ['punhado'], '✌️', 'Carimbo Duplo', 'Dois carimbos, uma mão, nenhum adicional.', aos(1, 2.6), [add('people', 3)], true),
  F('ricochete', [1, 3], ['punhado'], '🏓', 'Carimbo Ricochete', 'Bateu na mesa, no vizinho e deferiu os dois.', aos(1, 2.2), [add('ricochet', 1)], true),
  F('lote', [0, 4], ['duplo', 'ricochete'], '📦', 'Atendimento em Lote', 'O lote de março chega em agosto.', aos(1, 6), [add('people', 6)], true),
  F('carbono', [-1, 5], ['duplo'], '📃', 'Papel Carbono', 'Uma batida, três vias. Ninguém leu nenhuma.', aos(2, 7, 10.5), [add('people', 5)]),
  F('gigante', [1, 5], ['ricochete'], '☄️', 'Carimbo do Céu', 'Veio de instância superior. Bem superior.', aos(1, 9), [add('people', 8)], true, 'A cada 25 carimbadas, um gigante cai na fila'),
  F('carimbaco', [0, 6], ['lote'], '🔨', 'Carimbaço', 'Pesa oito quilos. O laudo pesa doze.', aos(1, 11), [add('people', 12)], true),
  F('rolo', [-1, 7], ['carbono'], '🧻', 'Carimbo de Rolo', 'Passou na folha, na mesa e no colega.', aos(2, 12, 16), [add('people', 8)], true, 'Rola por cima da pilha inteira'),
  F('quebragalho', [1, 7], ['gigante'], '🌿', 'Quebra-Galho Homologado', 'O galho recorreu da decisão.', aos(1, 14.5), [add('people', 14)]),
  F('familia', [0, 8], ['carimbaco'], '👪', 'Senha Família', 'Vale para a mãe, a sogra e o vizinho.', aos(2, 16, 20), [add('people', 14)]),
  F('carimbador', [-1, 9], ['rolo'], '👑', 'Cargo: Carimbador-Mor', 'Cargo vitalício. A tendinite também.', aos(1, 22), [mul('people', 1.5), mul('value', 1.35)], true, 'Cada carimbada leva 50% mais gente', 'carreira'),
  F('mutirao', [1, 9], ['quebragalho'], '📣', 'Mutirão do Carimbo', 'Um dia de esforço, seis meses de faixa.', aos(1, 21), [add('people', 20)], true),
  F('excursao', [0, 10], ['familia'], '🚌', 'Excursão de Ônibus', 'Vieram 46. Só um trouxe documento.', aos(2, 22.5, 26), [add('people', 25)]),
  F('estadio', [0, 11], ['excursao'], '🏟️', 'Carimbo de Estádio', 'A ola vale como protocolo.', aos(2, 28, 32), [add('people', 50)]),
  F('decreto', [0, 12], ['estadio'], '📜', 'Decreto: Fila Proibida', 'Artigo 1º: não há fila. Revogam-se as pessoas.', aos(1, 34), [add('people', 50)], true, 'Tira 10 mil de uma vez, a cada 10 s. Só abre depois da última visita do Seu Osvaldo'),
  // DINHEIRO: mais coxinhas por atendimento
  D('gorjeta', [0, 2], ['raiz'], '🪙', 'Caixinha de Natal', 'Está no balcão desde julho.', aos(3, 0.5, 3), [add('value', 1)]),
  D('taxa', [-1, 3], ['gorjeta'], '🧾', 'Taxa de Urgência', 'Não acelera nada, mas é urgente.', aos(3, 3.5, 9), [add('value', 1)]),
  D('pix', [1, 3], ['gorjeta'], '📲', 'Aceita Pix?', 'A maquininha está sem sinal desde 2019.', aos(1, 5.5), [add('value', 2)], true),
  D('cofrinho', [0, 4], ['gorjeta'], '🐖', 'Cofrinho do Setor', 'Quebraram no aperto. Tinha um botão.', aos(2, 6, 11), [add('value', 1)]),
  D('adicional', [0, 5], ['cofrinho'], '💼', 'Adicional de Insalubridade', 'O café conta como agente químico.', aos(2, 12, 18), [mul('value', 1.25)]),
  D('taxadataxa', [0, 6], ['adicional'], '🏦', 'Taxa da Taxa', 'Incide sobre si mesma. É linda.', aos(2, 17, 23.1), [mul('value', 1.4)]),
  D('ouro', [0, 7], ['taxadataxa'], '🥇', 'Carimbo de Ouro', 'Folheado. A folha é sulfite.', aos(1, 25.5), [mul('value', 2)], true, 'A fila passa a usar coroa'),
  D('auxilio', [0, 8], ['ouro'], '💰', 'Auxílio-Auxílio', 'Para quem já recebe auxílio.', aos(5, 27.4, 48.5), [mul('value', 1.3)]),
  // BRAÇO: carimbar mais rápido
  B('munheca', [0, 2], ['raiz'], '💪', 'Munheca Treinada', 'Três anos de academia, só do pulso.', aos(3, 0.6, 3), [add('chargeSpeed', 0.25)]),
  B('rodinha', [-1, 3], ['munheca'], '🪑', 'Cadeira de Rodinha', 'Tem quatro rodinhas. Três concordam.', aos(3, 1.8, 6), [add('cooldownSpeed', 0.25)]),
  B('alongamento', [1, 3], ['munheca'], '🤸', 'Ginástica Laboral', 'Obrigatória, às 7h, com caixa de som chiando.', aos(2, 3, 6), [add('chargeSpeed', 0.3)]),
  B('resma', [0, 4], ['munheca'], '📚', 'Resma Cheia', 'Vieram 480 folhas. As 20 estão em apuração.', aos(3, 2, 8), [add('paperMax', 8)]),
  B('duasmaos', [-1, 5], ['rodinha'], '🙌', 'Duas Mãos, Um Salário', 'O RH analisou e achou justíssimo.', aos(2, 5, 14), [add('cooldownSpeed', 0.4), add('chargeSpeed', 0.2)], true, 'A mão esquerda entra no serviço: as duas carimbam alternadas'),
  B('dedo', [1, 5], ['alongamento'], '👇', 'Dedo de Concursado', 'Aperta uma vez e só solta na aposentadoria.', aos(1, 4.5), [add('chargeSpeed', 0.1)], true, 'Segure para carimbar sozinho, sempre no verde. Para quando acaba a tinta ou o papel'),
  B('dedomolhado', [0, 6], ['resma'], '👅', 'Dedo Molhado', 'Técnica milenar de folhear. A vigilância discorda.', aos(3, 4.5, 10), [add('paperSpeed', 0.6), add('cooldownSpeed', 0.05)]),
  B('cotovelo', [-1, 7], ['duasmaos'], '🦾', 'Cotovelo Concursado', 'Passou em primeiro. O resto do braço, na lista.', aos(2, 13, 19), [add('chargeSpeed', 0.1)]),
  B('fogo', [1, 7], ['dedo'], '🔥', 'Carimbo em Chamas', 'O extintor está em licitação desde 2009.', aos(1, 9), [add('chargeSpeed', 0.1)], true, 'Combo 10 acende o carimbo: ganho ×1,5'),
  B('esteira', [0, 8], ['dedomolhado'], '🛤️', 'Esteira de Papel', 'Emprestada do supermercado. Não perguntaram.', aos(1, 8.5), [add('cooldownSpeed', 0.3)], true, 'Recarga automática de papel: nem segurando o carimbo para'),
  B('maco', [0, 9], ['esteira'], '🎁', 'Maço Premiado', 'Vem com brinde. O brinde é mais trabalho.', aos(1, 8), [add('paperMax', 4)], true, 'Cada maço que acaba paga um prêmio, maior se o maço for maior'),
  B('sinalverde', [0, 10], ['maco'], '🚦', 'Sinal Verde', 'Todo clique é verde. O semáforo pediu as contas.', aos(1, 22.3), [add('chargeSpeed', 0.15), add('cooldownSpeed', 0.15)], true, 'Todo clique sai verde'),
  B('patrimonio', [0, 11], ['sinalverde'], '🏛️', 'Munheca Tombada', 'Patrimônio histórico: proibido reformar.', aos(2, 26.2, 28.6), [add('chargeSpeed', 0.1), add('cooldownSpeed', 0.1)]),
  B('hidraulico', [0, 12], ['patrimonio'], '🏗️', 'Braço Hidráulico', 'Veio da obra parada. A obra segue parada.', aos(4, 27.8, 32.5), [add('chargeSpeed', 0.08), add('cooldownSpeed', 0.08)]),
  // TINTA: o verde paga mais, e a tinta dura
  T('tinta', [0, 2], ['raiz'], '🖋️', 'Tinta de Verdade', 'A anterior era suco de uva. Homologado.', aos(3, 0.4, 3), [add('perfectBonus', 0.5)]),
  T('tinteiro', [-1, 3], ['tinta'], '🪣', 'Balde de Tinta', 'A almofada original virou decoração.', aos(3, 2, 8), [add('inkMax', 6), add('freshStamps', 3)]),
  T('almofada', [1, 3], ['tinta'], '🟥', 'Almofada Macia', 'A única coisa confortável do prédio.', aos(2, 3.5, 7), [add('perfectBonus', 0.5)]),
  T('azul', [0, 4], ['tinta'], '🔵', 'Azul Regulamentar', 'Azul-escuro é outro setor.', aos(3, 4, 10), [add('perfectBonus', 0.25)]),
  T('molha', [-1, 5], ['tinteiro'], '💦', 'Molhada Profissional', 'Curso de 40 horas. Certificado sai em 2031.', aos(3, 4.5, 10), [add('inkSpeed', 0.6), add('perfectBonus', 0.1)]),
  T('mira', [1, 5], ['almofada'], '🎯', 'Mira Autenticada', 'Acerta a linha. Em três vias.', aos(3, 10, 18), [add('perfectWindow', 0.025)]),
  T('arcoiris', [0, 6], ['azul'], '🌈', 'Tinta Arco-Íris', 'O edital pedia uma cor. Não disse qual.', aos(1, 5.5), [add('perfectBonus', 0.5)], true, 'A tinta e as camisas da fila ficam coloridas'),
  T('tintaauto', [-1, 7], ['molha'], '🚰', 'Tinta Encanada', 'O encanador é o mesmo da água. Boa sorte.', aos(1, 7.5), [add('freshStamps', 3)], true, 'Recarga automática de tinta: nem segurando o carimbo para'),
  T('relevo', [1, 7], ['mira'], '🔖', 'Carimbo em Relevo', 'Dá pra ler no escuro, que é como trabalhamos.', aos(2, 15, 20.8), [add('perfectBonus', 0.4)]),
  T('firma', [0, 8], ['arcoiris'], '✍️', 'Reconhecer Firma', '“Oi, firma!” Pronto, reconhecida.', aos(1, 12), [add('perfectBonus', 2)], true),
  T('fresca', [-1, 9], ['tintaauto'], '🎨', 'Tinta Fresquinha', 'Cuidado: não encoste. Todos encostaram.', aos(2, 8, 13), [add('freshStamps', 2)]),
  T('importada', [1, 9], ['relevo', 'firma'], '🛢️', 'Tinta Importada', 'Do andar de cima. Pagou frete e taxa.', aos(2, 17, 23.1), [mul('perfectBonus', 1.15)]),
  T('diario', [0, 10], ['importada'], '📰', 'Tinta do Diário Oficial', 'Se saiu impresso, é verdade.', aos(5, 27, 39.5), [mul('perfectBonus', 1.1)]),
  // EQUIPE: atende junto com você. À esquerda sobe o Caio, à direita a Dona Cida
  E('estagiario', [0, 2], ['raiz'], '🧑‍💻', 'Caio, o Estagiário', 'Faz o trabalho de cinco, recebe um vale-coxinha.', aos(2, 0.8, 2.5), [add('autoRate', 0.7)], true),
  E('valecoxinha', [-1, 3], ['estagiario'], '🥟', 'Caio: Estagiário Sênior', 'Mesmo salário, só que em coxinha maior.', aos(2, 5.5, 9), [add('autoRate', 1)]),
  E('cida', [1, 3], ['estagiario'], '📇', 'Dona Cida do Protocolo', 'Sabe onde está tudo. Só não conta.', aos(2, 6, 11), [add('autoRate', 1.5)]),
  E('estagiario2', [0, 4], ['valecoxinha', 'cida'], '👥', 'Bia, Estagiária do Caio', 'Subiu na vida: agora ele tem a quem pedir café.', aos(2, 16, 21.2), [add('autoRate', 6)]),
  E('concursado', [-1, 5], ['valecoxinha'], '🕓', 'Concursado', 'Trabalha até as 16h. Às 15h47 já foi.', aos(2, 13, 18), [add('autoRate', 5)]),
  E('aviao', [1, 5], ['cida'], '✈️', 'Protocolo Aéreo', 'Chega antes do e-mail. Sem anexo.', aos(1, 7), [add('autoRate', 0.5)], true, 'A cada 4 carimbadas, aviões atendem mais gente'),
  E('reuniao', [0, 6], ['estagiario2'], '🗓️', 'Reunião de Alinhamento', 'Todos alinhados. Ninguém sabe com o quê.', aos(2, 21.8, 24.2), [mul('autoRate', 1.3)]),
  E('concurso', [-1, 7], ['concursado'], '🏫', 'Concurso Nacional', 'Dez milhões de inscritos, três vagas, uma cadeira.', aos(2, 22.4, 24.2), [mul('autoRate', 1.4)]),
  E('chefe', [1, 7], ['aviao'], '🧑‍💼', 'Cargo: Chefe de Repartição', 'Sua função agora é perguntar “e aí, como estamos?”.', aos(1, 21.2), [mul('autoRate', 3), mul('value', 2)], true, 'A equipe rende três vezes mais', 'carreira'),
  E('digital', [0, 8], ['reuniao'], '📱', 'Baixe o Aplicativo', 'A nota é 1,2. A fila migrou assim mesmo.', aos(2, 22.4, 24.2), [mul('autoRate', 1.15)], true, 'A cada 40 carimbadas, muita gente desiste e tenta pelo celular'),
  E('caiogerente', [-1, 9], ['concurso'], '👔', 'Caio: Gerente de Si Mesmo', 'Cobra metas dele. Não bateu nenhuma.', aos(1, 23.6), [mul('autoRate', 1.2)], true, 'Ele não manda em ninguém, mas ganhou crachá novo'),
  E('cidadiretora', [1, 9], ['digital'], '👩‍💼', 'Dona Cida: Diretora-Geral', '1ª medida: ninguém mexe na gaveta dela.', aos(1, 23.6), [mul('autoRate', 1.2)], true, 'A placa da mesa dela muda. A mesa, não'),
  E('caiochefe', [-1, 10], ['caiogerente'], '😎', 'Caio: Chefe da Dona Cida', 'Ela deixou. Por enquanto.', aos(1, 24.2), [mul('autoRate', 1.2)], true, 'De estagiário a chefe em uma hora'),
  E('cidaministra', [1, 10], ['cidadiretora'], '🎖️', 'Dona Cida: Ministra', 'O ministério cabe na gaveta. Está trancada.', aos(1, 24.5), [mul('autoRate', 1.25)], true, 'Continua carimbando no mesmo lugar'),
  // JEITINHO: sorte e crítico
  J('jeitinho1', [0, 2], ['raiz'], '😉', 'Jeitinho Nível 1', '“Deixa comigo.” Não deixaram nada com ele.', aos(3, 1, 4), [add('critChance', 0.04)]),
  J('conhecido', [0, 3], ['jeitinho1'], '🤝', 'Conhecido no Balcão 5', 'Ele também não resolve, mas acena.', aos(2, 3.5, 8), [add('luck', 0.3)]),
  J('gambiarra', [-1, 4], ['conhecido'], '🔧', 'Gambiarra Certificada', 'Fita, clipe e selo de qualidade. O selo é fita.', aos(2, 9, 15), [add('critChance', 0.06)]),
  J('caramelo', [1, 4], ['conhecido'], '🐕', 'Caramelo Efetivado', 'Primeiro lugar no concurso. Prova oral: au.', aos(1, 5), [add('luck', 0.1)], true, 'Mora na mesa e dá bônus a cada 15 carimbadas'),
  J('preferencial', [-1, 5], ['gambiarra'], '🎟️', 'Preferencial da Preferencial', 'Tem fila própria. É a maior de todas.', aos(2, 17, 23.1), [add('luck', 0.5)]),
  J('caixa', [1, 5], ['caramelo'], '🏃', 'Abriu Outro Guichê!', 'Não abriu. Mas correram do mesmo jeito.', aos(1, 8.5), [add('luck', 0.1)], true, 'A cada 12 carimbadas, a fila corre pro guichê que não existe'),
  J('jeitinho7', [0, 6], ['preferencial'], '🎩', 'Jeitinho Nível 7', 'Os níveis 2 a 6 sumiram do arquivo.', aos(1, 29.4), [add('luck', 0.4), add('critMult', 3)], true),
  J('rei', [1, 7], ['caixa'], '🃏', 'Cargo: Rei do Jeitinho', 'Conhece alguém que conhece alguém. É ele mesmo.', aos(1, 21.6), [mul('queuePower', 2), mul('value', 2)], true, 'Todos os poderes levam o dobro de gente', 'carreira'),
  J('ministerio', [0, 8], ['jeitinho7'], '🏰', 'Ministério do Jeitinho', 'Sem endereço. Mas todo mundo sabe chegar.', aos(3, 34, 40.3), [add('luck', 0.3), add('critMult', 2)]),
  // CAFÉ: combo, ritmo e Sexta 16h59
  C('cafezinho', [0, 2], ['raiz'], '☕', 'Cafezinho da Garrafa Térmica', 'Feito na segunda, servido até sexta.', aos(3, 1.2, 4.5), [add('comboStep', 0.02)], false, 'A fila também ganha cafezinho'),
  C('requentado', [-1, 3], ['cafezinho'], '♨️', 'Café Requentado', 'Já foi esquentado mais vezes que a cadeira.', aos(2, 4, 8), [add('comboCap', 3)]),
  C('bolo', [1, 3], ['cafezinho'], '🎂', 'Bolo de Alguém', 'Ninguém sabe quem faz anos. Parabéns!', aos(2, 6, 11), [add('comboCap', 5)], false, 'A fila entra na festa, de chapéu'),
  C('pausa', [0, 4], ['requentado', 'bolo'], '⏸️', 'Pausa do Café do Café', 'Para descansar da pausa anterior.', aos(2, 15, 21.6), [add('comboStep', 0.04)]),
  C('sexta', [-1, 5], ['requentado'], '🕔', 'Sextou com Ofício', 'Alegria autorizada em papel timbrado.', aos(2, 9, 14), [add('frenzyTime', 4)], true, 'A fila dança de óculos escuros'),
  C('chuva', [1, 5], ['bolo'], '🌧️', 'Chuva de Coxinha', 'Previsão: 100% de chance de fritura.', aos(1, 10), [add('critChance', 0.03)], true, 'Todo crítico faz chover e paga em dobro. A fila abre o guarda-chuva'),
  C('horaextra', [0, 6], ['sexta', 'pausa'], '🌙', 'Hora Extra Simbólica', 'O pagamento também é simbólico.', aos(1, 23.9), [add('frenzyTime', 4), add('comboCap', 10)], true),
  C('pamonha', [-1, 7], ['sexta'], '🌽', 'Carro da Pamonha', 'Passou na porta. A fila foi atrás.', aos(1, 12), [add('frenzyTime', 1)], true, 'A cada 20 carimbadas, passa o carro e leva gente da fila'),
  C('garrafao', [1, 7], ['chuva'], '🫖', 'Garrafão de 5 Litros', 'O edital pedia 500 ml. Vírgula é outro setor.', aos(2, 20, 25.5), [add('comboStep', 0.03)]),
  C('feriado', [0, 8], ['horaextra'], '🏖️', 'Feriado Prolongado', 'Emendou com o próximo. E com o outro.', aos(4, 27, 32.5), [add('frenzyTime', 1)], true, 'A cada 60 carimbadas, é feriado: um mar de gente vai embora'),
  C('cafeteira', [0, 9], ['feriado'], '🏭', 'Cafeteira Industrial', 'Barulho de avião. Gosto de avião também.', aos(4, 27, 33.3), [mul('comboStep', 1.3)]),
  // SISTEMA: poderes e eventos
  S('roteador', [0, 2], ['raiz'], '📡', 'Tirar da Tomada', 'E colocar de novo. TI concluída.', aos(2, 0.9, 3), [add('eventRate', 0.1), mul('queuePower', 1.05)]),
  S('planilha', [-1, 3], ['roteador'], '📊', 'Planilha Final v7 (2)', 'A certa é a “final mesmo AGORA VAI”.', aos(2, 5, 9), [mul('queuePower', 1.05)]),
  S('senha', [1, 3], ['roteador'], '🔑', 'Senha no Monitor', 'Colada com fita. A dica é: olhe a fita.', aos(2, 5, 10), [add('eventRate', 0.1)]),
  S('sistemanovo', [-1, 4], ['planilha'], '💾', 'Sistema Novo', 'Igual ao velho, só que agora em bege.', aos(2, 12, 18), [mul('queuePower', 1.1)]),
  S('raio', [1, 4], ['senha'], '⚡', 'Curto-Circuito', 'O eletricista olhou, benzeu e foi embora.', aos(1, 7.5), [add('eventRate', 0.05)], true, 'A cada 10 carimbadas, um raio atende a fila'),
  S('backup', [-1, 5], ['sistemanovo'], '🗄️', 'Backup em Papel', 'Imprimiram a internet. Falta grampear.', aos(2, 20.8, 26.2), [add('eventRate', 0.05), mul('queuePower', 1.05)]),
  S('ovni', [1, 5], ['raio'], '🛸', 'Abdução Administrativa', 'Levados para outro setor. Bem outro.', aos(1, 14), [add('eventRate', 0.05)], true, 'A cada 30 carimbadas, um disco leva gente. Alguns voltam verdes'),
  S('memoria', [0, 6], ['backup'], '🖥️', 'Computador com Memória', 'Lembra de tudo, principalmente das suas falhas.', aos(1, 27), [mul('queuePower', 1.15)], true),
  S('ia', [-1, 7], ['memoria'], '🤖', 'IA que Nega Tudo', 'Treinada com 40 anos de “não”.', aos(3, 27, 30.1), [mul('queuePower', 1.08)]),
  S('buraco', [1, 7], ['ovni'], '🕳️', 'Buraco Negro Administrativo', 'Nem a luz sai de lá. Processo então…', aos(3, 23.9, 30.1), [add('luck', 0.1)], true, 'A cada 90 carimbadas, engole um pedaço enorme da fila'),
]
