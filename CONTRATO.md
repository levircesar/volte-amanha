# Volte Amanhã: contrato entre módulos
Comédia brasileira: jogador é o único funcionário da Repartição Geral de Tudo e carimba uma fila de 1.000.000. Ri-se do sistema, nunca de quem está na fila.
Ação: cada clique carimba e paga na hora (live.charge 0→1 sobe sozinho; clique cedo demais só apressa). Verde (charge >= 1 - perfectWindow) = PERFEITO, 3x e combo; o verde espera. Nunca há erro nem punição. Moeda: vale-coxinha (🥟).
- Tipos: src/game/types.ts. Eventos: src/game/bus.ts (`on`). Estado: src/game/engine.ts (`useGame`, `actions`, `live`, `fmt`). NÃO editar src/game, App.tsx, main.tsx, package.json.
- Imports locais com extensão .ts/.tsx; `import type` para tipos.
- Cada agente escreve só na própria pasta: src/scene, src/ui, src/audio, src/content.
- Estado por frame vem de `live` (dentro de useFrame/rAF), nunca via setState por frame. Sempre use seletores: useGame(s => s.coins).
- Nenhum recurso externo (CDN, fontes, HDR, GLB, sons): tudo procedural.
Paleta: verde-repartição #7fa893, creme #f3e6c8, madeira #a8693a, vermelho carimbo #d8322a, amarelo #ffc93c, azul-caneta #24469c, tinta escura #2b2118. Clima: maquete cartoon, tarde quente, luz dourada.

## Divisão e coordenadas da cena
src/scene (mesa, papel, carimbo, câmera, luz), src/scene/fila (sala e fila), src/scene/eventos (sexta, Caramelo, Seu Osvaldo), src/ui (HUD e telas), src/ui/arvore (árvore).
Metros, Y para cima. Tampo y=0; papel no centro (0,0,0), ~0.5x0.68; mesa x -1.6..1.6, z -0.9..0.7; chão da sala y=-1.0; fila de z=-1.6 para -Z; paredes x=±4; teto y=2.8; porta na parede do fundo z=-14. Câmera ~(0,1.15,1.55) olhando para (0,0.1,-0.6), fov ~50. Luz principal quente vinda de +x,+y. Névoa creme 8..22. Só a cena principal cria luz com sombra.

## Insumos, levas e fila que muda (regras atuais)
- Tinta e papel acabam (`inkMax`, `paperMax`). Vazio: fase `esperando`; só R/F ou tocar no medidor recarrega (`molhando`/`pegando`), repetir apressa e o jogo volta já no verde. Carimbar vazio só emite `faltou`. Dá para recarregar antes de acabar. `tintaauto` e `esteira` fazem sozinhas.
- Cada clique atende `stats.people` fichas: `Leva.tsx` mostra o maço, `fugir('atendido')` leva a gente embora e o HUD soma a leva.
- Todo marco paga prêmio (`premio`).
- Poderes em `PODERES` (engine). A fila ganha acessórios conforme `VEM_DE` (fila/acessorios.ts) e cor conforme o total de níveis.

## Jogo completo (vale sobre o que estiver acima)
- Objetivo: zerar `TOTAL_QUEUE` (1.000.000) em ~1 h para uma pessoa comum; escolhas mudam o tempo. Não existe mais meta de demo.
- Carreiras: melhorias com `excl: 'carreira'`; comprar uma bloqueia as outras (`bloqueado`). Decreto: −10 mil a cada 10 s, só depois da 4ª visita do Seu Osvaldo (780 mil atendidos). O preço é fechado na assinatura (`decretoPreco`): `DECRETO_PREMIOS` vezes o prêmio dela, com teto na tabela.
- Finais: `content/finais.ts`; `state.final` (desta partida) e `state.finais` (vistos, sobrevivem ao recomeço). `ramosCompletos()` diz os ramos no máximo.
- Salvamento: automático a cada 5 s, a cada compra e ao fechar, em localStorage; `actions.menu()` salva e volta ao hub (`started: false`).
- Donos nesta etapa: `content/upgrades.ts`, `content/simulate.ts`, constantes de `game/engine.ts` = progressão; `src/ui/**` (menos `ajuda/`) = UI/UX; `src/ui/ajuda/**` e `content/ajuda.ts` = regras; `src/scene/**` e `src/audio/**` = principal.
- Prólogo: `game/abertura.ts` tem o compasso; `state.abertura` liga, `live.abertura` é o relógio. `actions.comecar()` = partida nova com prólogo; `actions.start()` entra direto.
- Gavetas: `salvarEm/carregarDe/listarSalvos/apagarSalvo` no motor, separadas do salvamento automático.
- Dedo de Concursado não recarrega: acabou tinta ou papel, para até recarregar (dá para apertar R/F sem soltar). Só Tinta Encanada e Esteira recarregam sozinhas.
- Fila por senha: `visitanteDaSenha(n)` (engine) diz quem tem cada senha e `live.senha` é a do guichê. A cena desenha senha, senha+1, senha+2…; ninguém troca de identidade no caminho. `live.senha` só anda quando alguém foi atendido (`live.atendido`).
- Fila travada (`filaTravada()`): enquanto o Seu Osvaldo está no guichê e nos `SAIDA_CHEFE / bossExit` segundos da despedida, ninguém é atendido (nem por poder ou equipe), mas as coxinhas entram com `TRAVADA_PAGA`.
- O anel do tempo (`Ring.tsx`) nunca some atrás de papel: `FRENTE` puxa a profundidade dele acima do leque. Folha nova na mesa tem de ficar abaixo disso.
- Eventos de clicar: `EVENTOS` (engine) tem tempo, cliques e prêmio. Todo clique passa por `actions.hitEvent()`; a cena reage a `eventHit`. Nunca o mesmo duas vezes seguidas; com tinta, papel e carimbo automáticos eles vêm mais (`PRESSA_AUTO`).
- Finais: a última frase arma a piada e o carimbo “Volte amanhã” no meio da tela remata, com `motivo` embaixo. Todo final novo precisa dos dois.
- Árvore: 10 colunas independentes (`ORDEM` em `content/upgrades.ts`); a linha cresce para baixo. Cada número que decide a escolha só existe no seu ramo (`DONO` em `simulate.ts`): Fila = gente por carimbada, Dinheiro = coxinhas, Braço = velocidade, Papel = tamanho, recarga e prêmio do maço, Tinta = bônus do verde e tinta, Equipe = quem atende junto (Caio e Dona Cida sobem de cargo) e a ajuda contra o Seu Osvaldo (`bossQuestions`, `bossExit`, `bossHelp`), Jeitinho = crítico e sorte, Café = combo, Sistema = poderes e eventos. Só os cargos (excl) misturam.
- Ritmo: aos 30 min a árvore deve estar por volta de metade (robô `pessoa`) a dois terços (`misto`), e encher perto do fim. Preços em `RITMO`.
- Especialidade: a pessoa escolhe (`state.foco`). A primeira melhoria depois do Crachá escolhe sozinha; o botão no topo da coluna troca (`actions.especializar`), à vontade no dia 1 e depois uma vez por dia. Desconto de `FOCO_BASE` até `FOCO_BASE + FOCO_CRESCE` conforme o ramo enche; os outros ramos não interferem. Ramo completo não troca mais, e o final dele passa na frente se ainda não foi visto.
- Ordem da árvore: filho nunca é mais barato que todos os pais, e o que melhora um prêmio ou poder vem depois de quem o cria (Maço antes da Esteira, Curto-Circuito antes da Planilha). Fio que muda de lugar não trava salvo: `isUnlocked` aceita quem já tem um nível.
- O Decreto abre pela Excursão ou pelo Estádio.
- Dica (`game/dica.ts`, `melhorCompra`): o 💡 no quadro e no botão Melhorias. Pesa coxinha e fila andando contra preço e espera; só aparece com especialidade escolhida e nunca aponta Cargo.
- Simulador: `lento` imita o ritmo do dono do jogo (partida real: 46 níveis aos 26 min); `dono` compra o mais barato e insiste na linha; `dica` faz o mesmo seguindo o 💡. Preço novo tem de servir para eles também.
- Ritmo: a referência é o robô `pessoa` do `simulate.ts`, calibrado por uma partida real (10 mil atendidos aos 17 min nos preços antigos). Os outros robôs jogam mais rápido.

## Conta e salvamento (src/conta)
- `cofre.ts` é a única porta para o localStorage da partida: automático, gavetas, finais e histórico. O motor grava por ele e não sabe se há conta. Som e dicas são do navegador e ficam de fora.
- Sem conta, valem as chaves de sempre (`volte-amanha-*`). Com conta, cada jogador tem a própria cópia (`va-conta-<id>:*`), apagada ao sair.
- `index.ts` envia o que mudou ao backend do Automator (`/api/game`, em `api.ts`): grava aqui primeiro, envia depois. Automático a cada 30 s, ao voltar ao início e ao esconder a aba; o resto, na hora.
- O automático tem `rev`. Se a conta andou em outro aparelho, a pessoa escolhe no hub (`Conflito.tsx`); nunca no meio da partida. Gavetas: vale a última gravação.
- Ao entrar, o que foi jogado como anônimo vai para a conta. O que não couber continua no navegador.
- `VITE_API_URL` troca o servidor. Padrão: `http://localhost:3001` em dev e `https://automator.rivelsec.com` no build. A origem do jogo precisa estar em `GAME_ORIGINS` no Automator.

## Expediente (dias)
- O dia vai de `ABRE` a `ULTIMO_MINUTO` em `DIA_SEGUNDOS` de jogo; `state.dia` e `state.hora`. O relógio para na árvore, na pausa, no prólogo, com a fila travada e nas 16h59. Evento novo não começa no fim da tarde.
- Às 16h59 começa o evento `sexta` (nome antigo; hoje é o fim de todo dia), que não é mais sorteado. Bandeirinhas e globo só quando `ehSexta(dia)`.
- Depois dele, `fechando`: o jogo espera `duracaoFecho(dia)`, paga `PREMIO_DIA × dayPay` e amanhece. Clique novo pula depois de `TRAVA_FECHO`; segurar não pula. Nada se perde na virada, e não há decisão ali. O carimbo do dia é azul e pequeno: o vermelho gigante é só do final.
- Luz: `scene/hora.ts` tem a tabela por hora e o objeto `luz`, que sala e lâmpadas leem. Nada de textura repintada por quadro nem luz nova com sombra.
- `content/expediente.ts`: despedidas, manhãs e as três classes por dias. O ramo escolhe o final; os dias, a abertura, o “Dia N” do carimbo e a classe. `conta.dias` guarda isso no histórico e o álbum mostra os selos.
- Ramo Expediente é dono de `dayPay`, `morning`, `lunch` e `seniority`. A coluna Fila é o zero do quadro (`centroRamo`), então a árvore é mais larga à direita.
