import type { Branch } from '../game/types.ts'

/** Finais do jogo. Ramo: vale quem levou todas as melhorias daquele ramo ao máximo (carreiras não contam). */
export interface Final { id: string; icone: string; nome: string; dica: string; ramo?: Branch; frases: string[] }
export const FINAIS: Final[] = [
  { id: 'padrao', icone: '📄', nome: 'Falta um Documento', dica: 'Zere a fila sem completar nenhum ramo.', frases: ['A senha 1.000.000 chega ao guichê.', 'É a sua, de 11 anos atrás, para tomar posse do cargo.', 'Você ergue o carimbo. A música para.', '“Falta um documento.”'] },
  { id: 'fila', icone: '🏺', nome: 'O Museu da Fila', dica: 'Complete o ramo Fila.', ramo: 'fila', frases: ['A fila entrou em extinção numa terça-feira.', 'Guardaram as duas últimas pessoas num vidro.', 'O museu abriu hoje. É um sucesso.', '“A fila para ver a fila é ali.”'] },
  { id: 'dinheiro', icone: '💰', nome: 'O Dono do Prédio', dica: 'Complete o ramo Dinheiro.', ramo: 'dinheiro', frases: ['Você juntou coxinha para comprar o prédio.', 'Comprou.', 'O prédio veio com uma fila na porta.', '“O senhor é o dono? Retire uma senha.”'] },
  { id: 'braco', icone: '💪', nome: 'A Munheca de Bronze', dica: 'Complete o ramo Braço.', ramo: 'braco', frases: ['O último carimbo foi sentido em três estados.', 'Ergueram uma estátua. Do seu pulso.', 'A placa saiu com o nome de outra pessoa.', '“É só entrar com recurso.”'] },
  { id: 'tinta', icone: '🌈', nome: 'O País Carimbado', dica: 'Complete o ramo Tinta.', ramo: 'tinta', frases: ['A fila acabou, mas ainda tinha tinta.', 'Carimbaram o prédio, a rua e um pombo.', 'O pombo agora vale como documento.', '“Só aceitamos pombo original.”'] },
  { id: 'equipe', icone: '🎉', nome: 'A Repartição Sem Você', dica: 'Complete o ramo Equipe.', ramo: 'equipe', frases: ['A equipe zerou a fila. Você estava no banheiro.', 'Dona Cida virou ministra. O estagiário, chefe dela.', 'Fizeram uma festa e deixaram um recado.', '“Tem bolo. Tinha.”'] },
  { id: 'jeitinho', icone: '🎩', nome: 'Resolvido Por Fora', dica: 'Complete o ramo Jeitinho.', ramo: 'jeitinho', frases: ['Ninguém viu a fila sumir.', 'Perguntaram como. Você só piscou.', 'O processo foi arquivado antes de existir.', '“Que fila?”'] },
  { id: 'cafe', icone: '☕', nome: 'A Pausa Eterna', dica: 'Complete o ramo Café.', ramo: 'cafe', frases: ['Último atendido às 16h59 de uma sexta.', 'Você serviu um café e sentou.', 'Isso foi há seis anos.', '“Já volto.”'] },
  { id: 'sistema', icone: '🖥️', nome: 'O Sistema Assumiu', dica: 'Complete o ramo Sistema.', ramo: 'sistema', frases: ['O computador de 1998 pediu a palavra.', 'Atendeu a si mesmo e deferiu a própria posse.', 'Agora quem está na fila é você.', '“Senha 0000001. Aguarde.”'] },
  { id: 'caramelo', icone: '🐕', nome: 'Caramelo Presidente', dica: 'Secreto: leve-o para a mesa, não aceite nenhum cargo e deixe os ramos incompletos.', frases: ['Você recusou todos os cargos.', 'Alguém precisava aceitar.', 'Foi eleito por unanimidade e um latido.', '“Au.” (Deferido.)'] },
  { id: 'tudo', icone: '🕳️', nome: 'O Fim da Burocracia', dica: 'Complete quatro ramos na mesma partida.', frases: ['Não sobrou nada para carimbar.', 'O papel acabou. A tinta acabou. A cadeira pediu demissão.', 'Do nada, surge um guichê novo.', '“Para encerrar o universo, retire uma senha.”'] },
]
