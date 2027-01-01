# Etapa 4: História — Plano de implementação

> **Para quem executa:** use superpowers:executing-plans, tarefa por tarefa.

**Goal:** o mestre conduz a história pelo painel: cenas com texto para ler, pedidos de teste, votações e notas. Os jogadores veem a cena ilustrada e respondem no celular. O primeiro ato de "O Sino de Pedrafonte" vem completo.

**Architecture:** o que todos veem mora em um documento só, `publico/agora`. O que é do mestre mora em `segredos/historia`. A aventura é conteúdo tipado em `src/conteudo/aventura/`, conferido por testes. As ilustrações usam o mesmo motor de cena da página inicial.

**Spec:** `docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md`

## Dados novos em `mesas/{codigo}`

| Caminho | Conteúdo | Lê | Grava |
|---|---|---|---|
| `publico/agora` | `cena, pedido, votacao` | membros | mestre |
| `segredos/historia` | `cena, vistas, escolhas, cd, notas` | mestre | mestre |
| `votos/{uid}` | `votacao, opcao` | membros | a própria pessoa, com a votação aberta |
| `registro/{id}.pedido` | qual pedido a rolagem responde | membros | quem rolou |

## Review Focus

- As regras do banco são coladas à mão. Se o site novo encontrar as regras antigas, a mesa continua funcionando e o mestre é avisado do que fazer.
- Dificuldade escondida nunca chega ao aparelho do jogador.
- Jogador que entra no meio de um pedido ou de uma votação vê e responde.
- Empate na votação: o mestre decide.
- Trocar de cena com pedido ou votação aberta encerra os dois.

### Tarefa 1: Regras do banco
### Tarefa 2: Lógica (`src/mesa/historia.ts`)
`apurar(votacao, votos)`, `respostas(pedido, registro, personagens, cd)`, `bonusDoTeste(ficha, teste)`, `nomeDoTeste(teste)`.
### Tarefa 3: Aventura, ato 1 (`src/conteudo/aventura/`)
Praça, torre, cemitério e trilha. Teste: todo caminho leva a uma cena que existe, toda cena é alcançável, todo monstro e lugar existem.
### Tarefa 4: Lugares (`src/arte/lugares/`)
Torre por dentro, cemitério e trilha, com os heróis do grupo dentro da cena.
### Tarefa 5: Telas do mestre e do jogador
### Tarefa 6: Partida de ponta a ponta
