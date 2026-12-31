import { BASE_STATS, CHEFES, ESPACOS, MIN_CHARGE, PODERES, RECARGA_SECONDS, TOTAL_QUEUE, fmt } from '../game/engine.ts'
import { FINAIS } from './finais.ts'
import { UPGRADES } from './upgrades.ts'

/** Textos do folheto "Como jogar" e das dicas. Todo número vem das constantes do motor: mudou lá, muda aqui. */
const n = (v: number, casas = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: casas })
const pct = (v: number) => n(v * 100, 0) + '%'
const nome = (id: string, reserva: string) => UPGRADES.find(u => u.id === id)?.name ?? reserva
const lista = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1)

export const N_CARREIRAS = UPGRADES.filter(u => u.excl === 'carreira').length
const N_RAMOS = new Set(UPGRADES.map(u => u.branch)).size
const RITMOS = Object.values(PODERES).map(p => p.cada)

export type PaginaId = 'objetivo' | 'verde' | 'insumos' | 'equipe' | 'melhorias' | 'eventos' | 'finais' | 'salvar' | 'controles'
export interface Item { icone?: string; teclas?: string[]; forte: string; texto: string }
export interface Pagina { id: PaginaId; aba: string; titulo: string; itens: Item[] }

export const PAGINAS: Pagina[] = [
  { id: 'objetivo', aba: 'O serviço', titulo: 'Zere a fila', itens: [
    { icone: '👆', forte: 'Clique para carimbar.', texto: 'Cada carimbada atende gente e paga vales-coxinha 🥟 na hora.' },
    { icone: '🎁', forte: 'A fila paga prêmios.', texto: 'A barra lá em cima mostra quanto falta para o próximo.' },
    { icone: '🍃', forte: 'Não existe erro.', texto: 'Nada tira seus vales e a fila nunca cresce. Pare quando quiser.' },
  ] },
  { id: 'verde', aba: 'O verde', titulo: 'No verde, paga mais', itens: [
    { icone: '🟢', forte: `Verde paga ${n(BASE_STATS.perfectBonus)}×.`, texto: 'O braço sobe sozinho e espera ali. Sem pressa.' },
    { icone: '🔥', forte: 'Verde seguido faz combo.', texto: `Cada um soma ${pct(BASE_STATS.comboStep)} de ganho, até ${n(BASE_STATS.comboCap)} no começo. Fora do verde, o combo só perde 1.` },
    { icone: '⏩', forte: 'Clicou cedo? Tudo bem.', texto: `Antes de ${pct(MIN_CHARGE)} da subida, o clique apressa o braço. Depois, já carimba e paga o normal.` },
  ] },
  { id: 'insumos', aba: 'Tinta e papel', titulo: 'Tinta e papel acabam', itens: [
    { icone: '👆', forte: 'Acabou? O carimbo para.', texto: 'Aperte R para tinta ou F para papel, ou toque no medidor.' },
    { icone: '⏱️', forte: 'Dá para recarregar antes.', texto: `Leva ${n(RECARGA_SECONDS)} s, repetir apressa, e o braço volta já no verde.` },
    { icone: '🎨', forte: 'Tinta fresca paga dobrado.', texto: `São ${n(BASE_STATS.freshStamps)} carimbadas, no começo. Só vale se a tinta estava no fim: molhar cedo demais não dá bônus.` },
  ] },
  { id: 'equipe', aba: 'Equipe e poderes', titulo: 'A fila só anda com você', itens: [
    { icone: '👥', forte: 'A equipe acompanha seu carimbo.', texto: 'Cada carimbada sua soma o que ela fez. Você parou, ela para.' },
    { icone: '⚡', forte: 'Poderes contam carimbadas.', texto: `Eles disparam sozinhos, a cada ${Math.min(...RITMOS)} a ${Math.max(...RITMOS)}, conforme o poder.` },
    { icone: '👀', forte: 'Olhe para os lados.', texto: 'A equipe fica à direita; a copa, à esquerda. O que você compra aparece lá.' },
  ] },
  { id: 'melhorias', aba: 'Melhorias', titulo: 'Gaste seus vales', itens: [
    { icone: '🗂️', forte: 'Compre no botão Melhorias.', texto: 'Com o quadro aberto, o jogo inteiro espera por você.' },
    { icone: '🔓', forte: 'Uma compra libera as vizinhas.', texto: `São ${N_RAMOS} ramos independentes, um por coluna. Quanto mais embaixo, mais forte.` },
    { icone: '🎓', forte: 'Especialista paga menos.', texto: 'O ramo da primeira melhoria depois do Crachá vira sua especialidade e fica bem mais barato. Cada compra nele aumenta o desconto. Dá para trocar no topo da coluna, uma vez por dia.' },
    { icone: '💡', forte: 'Sem saber o que comprar?', texto: 'A lâmpada aponta a melhoria que mais acelera sua partida pelo preço. Às vezes vale juntar para ela.' },
    { icone: '👑', forte: `Cargo: escolha só 1 de ${N_CARREIRAS}.`, texto: 'É um bônus forte: clique, equipe ou poderes. Escolheu um, os outros fecham até a próxima partida.' },
  ] },
  { id: 'eventos', aba: 'Eventos', titulo: 'De repente, na repartição', itens: [
    { icone: '🕔', forte: 'O último minuto.', texto: 'O expediente vai das 8h às 17h. Às 16h59, tudo fica mais rápido, o ganho triplica e a tinta não acaba.' },
    { icone: '📅', forte: 'Volte amanhã.', texto: 'Às 17h o dia fecha, paga um prêmio e outro começa. Nada se perde. Os dias que você levar mudam como o final é contado.' },
    { icone: '🖥️', forte: 'Sistema fora do ar.', texto: 'Bata no monitor até voltar: paga prêmio. Se deixar, ele volta sozinho.' },
    { icone: '🐕', forte: 'Caramelo.', texto: 'Um toque nele rende prêmio. Se for embora, um dia ele volta.' },
    { icone: '🏃', forte: 'Fura-fila, ventania e telefone.', texto: 'Largue o carimbo e clique no alvo até acabar. Paga prêmio e leva gente da fila. Com tudo automático, aparecem mais.' },
    { icone: '🙋', forte: 'Seu Osvaldo.', texto: `Traz uma perguntinha aos ${lista(CHEFES.map(c => fmt(c.em)))} atendidos. Enquanto está ali, a fila trava, mas o ganho dobra. Responda carimbando: o verde responde mais. Se o tempo acabar, ele volta depois. No ramo Equipe, o Caio e a Bia ajudam a despachar ele.` },
  ] },
  { id: 'finais', aba: 'Finais', titulo: `São ${FINAIS.length} finais`, itens: [
    { icone: '👥', forte: 'Quer a fila andando mais rápido?', texto: 'O ramo Fila, no meio, é o que tira mais gente por carimbada. O número verde diz quanto.' },
    { icone: '🌳', forte: 'Suas melhorias escolhem o final.', texto: 'Leve tudo de um ramo ao máximo para mudar a cena. Cargos e o Decreto são extras: não precisa deles.' },
    { icone: '🔁', forte: 'Completou mais de um?', texto: 'O jogo dá preferência a um que você ainda não viu.' },
    { icone: '🤫', forte: 'Há finais fora dos ramos.', texto: 'Às vezes, o que você não escolheu também conta.' },
  ] },
  { id: 'salvar', aba: 'Salvamento', titulo: 'O jogo salva sozinho', itens: [
    { icone: '🔄', forte: 'Pode fechar a página.', texto: 'Ele salva a toda hora, a cada compra e ao sair. Depois, use Continuar.' },
    { icone: '💾', forte: 'Quer escolher a hora?', texto: `No menu ☰, Salvar jogo guarda a partida em uma de ${ESPACOS} gavetas. Carregar jogo volta àquele ponto. Salve antes do fim para ver outros finais.` },
    { icone: '📍', forte: 'Com Google, vai junto com você.', texto: 'A conta abre em qualquer aparelho. Como anônimo, fica só neste navegador, e a janela anônima esquece tudo ao fechar.' },
    { icone: '🗑️', forte: 'O que apaga o Continuar:', texto: 'zerar a fila, confirmar um jogo novo ou carregar uma gaveta. As gavetas ficam até você apagar ou limpar os dados do navegador.' },
    { icone: '🏅', forte: 'Os finais vistos ficam.', texto: 'Moram no álbum da tela inicial. Só limpar os dados do navegador apaga.' },
  ] },
  { id: 'controles', aba: 'Controles', titulo: 'Controles', itens: [
    { teclas: ['Clique', 'Toque', 'Espaço'], forte: 'Carimbar', texto: '' },
    { teclas: ['Segurar'], forte: 'Carimbar sem parar', texto: `depois de comprar ${nome('dedo', 'a melhoria de segurar')}` },
    { teclas: ['R'], forte: 'Molhar o carimbo', texto: 'ou toque no medidor de tinta' },
    { teclas: ['F'], forte: 'Pegar papel', texto: 'ou toque no medidor de papel' },
    { teclas: ['←', '→'], forte: 'Olhar para os lados', texto: 'também A e D, ou os botões nos cantos' },
    { teclas: ['T'], forte: 'Abrir e fechar as melhorias', texto: 'ou o botão no alto' },
    { teclas: ['Esc'], forte: 'Pausar', texto: 'ou o botão ☰ no alto. Também fecha o que estiver aberto' },
  ] },
]
export const FILA_CHEIA = TOTAL_QUEUE

/** Dicas de primeira vez, em ordem de prioridade. Até ~60 caracteres; as condições ficam em ui/ajuda/Dicas.tsx. */
export type DicaId = 'chefe' | 'sexta' | 'sistema' | 'caramelo' | 'furafila' | 'ventania' | 'telefone' | 'segurar' | 'lados' | 'poder' | 'carreira' | 'ramo' | 'recarregar' | 'parada'
export interface DadosDica { teclado: boolean; cada: number; ramo: string }
export const DICAS: Record<DicaId, (d: DadosDica) => string> = {
  chefe: () => 'A fila travou! Carimbe para responder. O verde vale mais',
  furafila: () => 'Ele aparece atrás do balcão. Clique antes que ele suma',
  ventania: () => 'Clique em cada papel voando',
  telefone: () => 'Só dá para atender quando ele está tocando',
  sexta: () => 'Até as 17h, a tinta não acaba. Carimbe sem dó!',
  sistema: () => 'Procure o monitor com a seta em cima e bata nele',
  caramelo: () => 'Um toque no Caramelo já rende um prêmio',
  segurar: d => d.teclado ? 'Agora é só segurar o clique ou o espaço' : 'Agora é só segurar o dedo na tela',
  lados: d => d.teclado ? 'Gente nova na equipe! Espie os lados com ← e →' : 'Gente nova na equipe! Espie os lados: ◀ ▶',
  poder: d => `Esse poder volta sozinho a cada ${d.cada} carimbadas`,
  carreira: () => 'Já dá para assumir um cargo! Escolha só um por partida',
  ramo: d => `Falta 1 melhoria no ramo ${d.ramo}: pode mudar o final`,
  recarregar: d => d.teclado ? 'Tinta no fim! Aperte R e ganhe tinta fresca' : 'Tinta no fim! Toque no medidor e ganhe tinta fresca',
  parada: () => 'A equipe só trabalha enquanto você carimba',
}
