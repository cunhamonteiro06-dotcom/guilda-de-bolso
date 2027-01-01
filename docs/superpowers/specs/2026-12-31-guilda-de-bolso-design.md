# RPG de mesa no navegador: "Guilda de Bolso" (nome provisório)

## Context

Você quer jogar RPG de mesa com amigos que nunca jogaram, tudo no navegador. Uma pessoa do grupo é o mestre e cada jogador usa o próprio celular. História, combate no mapa e escolhas têm o mesmo peso.

**Vai dar certo se** um amigo abrir o link, escolher um herói e jogar em poucos minutos sem ler regras, e se o mestre de primeira viagem conseguir conduzir a aventura inteira pelo painel.

**Vai falhar se** parecer planilha, se a mesa cair quando um celular travar, ou se o mestre não puder corrigir ou improvisar.

**O que você decidiu:** cada um no seu celular · mestre humano · os três focos juntos · Firebase + GitHub Pages · 5ª edição simplificada · pixel art · fantasia e aventura · amigos iniciantes.

O Meu Armário **não é alterado**. O jogo nasce em um repositório novo.

## Caminhos considerados

| Caminho | Por que sim / por que não |
|---|---|
| **Firebase + GitHub Pages (escolhido)** | Campanha salva, reconexão automática, segredos do mestre protegidos no servidor. Pede uma configuração inicial. |
| Aparelho do mestre como servidor | Sem conta nova, mas a mesa cai se ele fechar a aba, e o 4G pode bloquear a conexão. |
| Projeto novo no Lovable | Tudo pronto, mas gasta créditos. |

## Como vai ser jogar

**Entrar:** o mestre cria a mesa e recebe um código de 6 letras. O jogador abre o link, digita código e nome, e escolhe um herói pronto ou monta o seu em 3 passos. Não há cadastro.

```
 JOGADOR (celular)              MESTRE (notebook, tablet ou celular)
┌──────────────────┐           ┌───────────┬───────────────┬──────────┐
│ Sua vez, Lia!    │           │ Cenas     │ Leia em voz   │ Mesa     │
│ ┌──────────────┐ │           │ 1 Vila  ✓ │ alta: "O sino │ Lia 9/12 │
│ │ mapa pixel   │ │           │ 2 Estrada │ parou..."     │ Rui 4/10 │
│ └──────────────┘ │           │ 3 Cripta ◄│ [Pedir teste] │ Esquel.3 │
│ PV 9/12   CA 15  │           │ Livre  +  │ [Abrir voto]  │ [Dano]   │
│ [Mover] [Atacar] │           │ Notas     │ [Iniciar luta]│ [Curar]  │
│ [Magia] [Mais]   │           └───────────┴───────────────┴──────────┘
└──────────────────┘
```

- **História:** o mestre lê o trecho em voz alta, e a cena aparece ilustrada para todos.
- **Escolhas:** o mestre abre uma votação. Em testes, o jogador toca em "Rolar" e vê a conta explicada: `14 + 3 = 17, passou!`. O mestre decide se a dificuldade aparece.
- **Combate:** mapa quadriculado com névoa. Na sua vez, o jogador vê onde pode andar e quem pode atingir. O mestre move os monstros com ajuda de uma ação sugerida.
- **Improviso:** cena livre com qualquer mapa e monstro do jogo. O mestre corrige PV, condição, posição ou turno a qualquer momento e desfaz a última ação.

## Regras (SRD 5.2.1, licença CC-BY-4.0)

- **Entra:** 6 atributos, perícias, vantagem/desvantagem, CA, iniciativa, ação/movimento/ação bônus, crítico, espaços de magia (1º e 2º círculo), testes contra a morte, descanso curto/longo, 6 condições comuns e níveis 1 a 3.
- **Personagens:** Guerreiro, Ladino, Clérigo e Mago; Humano, Elfo, Anão e Pequenino; 8 heróis prontos.
- **Monstros:** cerca de 10, todos do SRD (goblin, esqueleto, zumbi, lobo...).
- **Fica fora:** ataque de oportunidade automático, agarrar, peso de carga, componentes de magia e multiclasse. O mestre pode aplicar à mão.
- **Cuidados legais:** textos em português escritos por mim, crédito do SRD na tela "Sobre", e nada da marca D&D nem de criaturas exclusivas dela.

## Aventura inicial: "O Sino de Pedrafonte"

História original de 3 a 4 horas. O sino que mantém os mortos dormindo foi roubado de uma vila. São 3 atos, cerca de 12 cenas, 4 mapas, 4 lutas e 3 finais conforme as votações. Cada cena traz texto para ler, testes prontos, dicas de "se os jogadores..." e ajuste para 3, 4 ou 5 heróis. A primeira luta funciona como tutorial.

## Como será construído

**Base:** Vite, React, TypeScript, Vitest e Playwright; Firebase com login anônimo e Firestore. Mapa em canvas e o resto em HTML, para texto legível no celular. Título em fonte pixel e leitura em fonte comum.

| Parte | Responsabilidade |
|---|---|
| `src/regras/` | Funções puras: dados, testes, ataque, dano, magia, turnos. Sem tela nem rede. |
| `src/conteudo/` | Classes, magias, monstros, mapas e aventura como dados validados. |
| `src/mesa/` | Leitura e escrita no Firestore, fila de ações, reconexão. |
| `src/mapa/` | Desenho do mapa, peças, névoa, toque e zoom. |
| `src/telas/` | Início, entrada, jogador, mestre, ajuda, sobre. |
| `firestore.rules` | Quem pode ler e gravar cada coisa. |

**Decisão central, quem manda no estado:** o jogador grava uma *ação* ("ataquei o goblin, tirei 17"). O aplicativo do mestre valida, aplica pela função de regras em uma transação e publica o resultado. Se o celular do mestre dormir, as ações esperam na fila e nada se perde nem é aplicado duas vezes.

**Dados** em `mesas/{codigo}`:
- públicos para a mesa: cena atual, combate, `personagens`, `fichas` (peças visíveis), `votos`, `registro` (últimas 50 entradas);
- `acoes`: o jogador cria, só o mestre resolve;
- `segredos`: PV dos monstros, peças ocultas, notas e dificuldades, só para o mestre.

**Segurança e perda de aparelho:**
- Mesas não podem ser listadas. O mestre pode trancar a mesa e remover alguém.
- O mestre recebe uma **chave de recuperação** para voltar por outro aparelho.
- Se um jogador trocar de celular, o mestre devolve o personagem a ele.

**Limites que aceito nesta versão:**
- Os dados são rolados no aparelho de cada um, então alguém muito técnico poderia trapacear. É uma mesa entre amigos.
- O repositório é público, então um jogador curioso poderia ler a aventura.
- O plano gratuito do Firebase não pede cartão. Se a cota diária acabar, o jogo para até o dia seguinte, sem cobrança. Vou medir o consumo de uma sessão simulada.

**Arte:** o estilo do jogo Pindorama, a pedido do autor dos dois jogos. Vista de cima, mata fechada nas bordas, penumbra verde-azulada e luz quente de fogo.
- `src/arte/folhas/vila.webp` reúne os desenhos do Pindorama que servem para fantasia. Objetos novos são montados com as mesmas texturas ou seguem o mesmo pixel.
- `src/arte/cena.ts` desenha qualquer lugar: chão, coisas em ordem de profundidade, névoa e uma camada de luz que multiplica as cores. Os mapas de combate usam a mesma função.
- `src/arte/cinema.ts` dá o acabamento de cor, com uma versão simples para aparelhos sem WebGL.
- `src/arte/herois.ts` veste o mesmo boneco com a roupa, a cabeça e a arma de cada classe.

## Etapas (cada uma termina funcionando)

1. **Preparação:** repositório, estrutura do projeto, emulador do Firebase, publicação automática e página inicial no ar.
2. **Regras e conteúdo:** motor de regras com testes escritos antes do código; classes, magias e monstros.
3. **Mesa e ficha:** criar e entrar na mesa, heróis, ficha, dados e registro ao vivo. Já serve de apoio para uma mesa presencial.
4. **História:** painel do mestre, cenas, pedidos de teste, votação e notas.
5. **Combate:** mapa, névoa, iniciativa, ações, magias, monstros e desfazer.
6. **Aventura e acabamento:** aventura completa, ajuda para iniciantes, guia do mestre, sons opcionais, tela sempre acesa e revisão no celular.

No início de cada etapa eu detalho as tarefas (skill `writing-plans`). No fim, você recebe o link para testar. O desenho e as etapas ficam em `docs/` no repositório novo.

## O que preciso de você

1. **Repositório:** aprovar o formulário que vou abrir (`guilda-de-bolso`, **público**, porque o GitHub Pages gratuito exige).
2. **Página:** no repositório, Settings → Pages → Source: *GitHub Actions*.
3. **Firebase** (antes de testar em celulares reais, na etapa 3): criar o projeto gratuito, ativar o login anônimo e o Firestore em São Paulo, colar as regras que eu entregar e me mandar o `firebaseConfig`. Ele é público por natureza, não é senha. Envio o passo a passo.

Até o item 3, trabalho com o emulador e não fico parado.

## Verificação

- **Regras:** testes unitários com dados fixos cobrindo crítico, vantagem, morte, magia e turnos.
- **Permissões** (emulador): jogador não lê `segredos`, não altera o herói de outro nem resolve ações; quem é de fora não lista mesas; chave errada não vira mestre.
- **Partida completa** (Playwright, emulador): 1 mestre e 3 jogadores em telas de celular criam a mesa, votam, fazem testes e terminam uma luta. No meio, um jogador e o mestre recarregam a página, e nada se perde ou duplica.
- **Aventura:** teste que percorre todas as cenas e confirma que os 3 finais são alcançáveis e que nenhum mapa ou monstro está faltando.
- **Visual:** comparar com as imagens de referência do Pindorama; capturas em 360 px, 390 px, tablet e notebook, com alvos de toque de 44 px e textos legíveis.
- **Site publicado:** abrir o link final, criar uma mesa real e entrar por um segundo aparelho, com a sua ajuda.

## Fora desta versão

Editor de mapas, chat de voz ou vídeo, mestre por IA, níveis acima de 3, mais aventuras e aplicativo de loja. A estrutura de conteúdo permite incluir novas aventuras depois sem mexer no motor.
