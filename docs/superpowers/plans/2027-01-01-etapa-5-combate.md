# Etapa 5: Combate no mapa — Plano de implementação

> **Para quem executa:** use superpowers:executing-plans, tarefa por tarefa.

**Goal:** lutas por turnos em um mapa quadriculado. Cada jogador move e ataca pelo celular, o mestre comanda os monstros com ações sugeridas, e dá para corrigir e desfazer.

**Architecture:** o aparelho do mestre é o juiz. O jogador grava um *pedido* em `acoes`. O juiz lê o pedido, roda `executar` das regras em uma transação e publica o resultado. A luta completa fica em `segredos/combate`; `publico/combate` é a mesma luta sem o que os jogadores não sabem. Se o aparelho do mestre dormir, os pedidos esperam.

**Spec:** `docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md`

## Dados novos em `mesas/{codigo}`

| Caminho | Conteúdo | Lê | Grava |
|---|---|---|---|
| `segredos/combate` | a luta inteira, o mapa e o que já foi revelado | mestre | mestre |
| `segredos/passo-0..7` | as últimas 8 situações, para desfazer | mestre | mestre |
| `publico/combate` | a luta censurada e os últimos acontecimentos | membros | mestre |
| `acoes/{id}` | `autor, acao, estado, motivo, em` | quem pediu e o mestre | quem pediu cria; o mestre responde |

As regras de `segredos/*` e `publico/*` passam a valer para qualquer documento novo dessas pastas (menos a chave), para a etapa 6 não precisar de regras novas.

## Review Focus

- O jogador nunca recebe a vida, a armadura nem a posição de monstros escondidos, nem olhando os dados.
- Pedido repetido, atrasado ou fora da vez não muda a luta, e o jogador vê o motivo.
- Dois aparelhos do mestre abertos não aplicam a mesma ação duas vezes.
- Recarregar qualquer aparelho no meio da luta continua do mesmo ponto.
- No celular, cada quadrado tem pelo menos 44 px e o mapa rola com o dedo.

### Tarefa 1: Regras do banco
### Tarefa 2: Regras do jogo: obstáculo baixo, ajustes do mestre, censura, início e fim da luta
### Tarefa 3: Mapas de batalha (`src/conteudo/aventura/mapas.ts`)
### Tarefa 4: Juiz (`src/mesa/luta.ts`)
### Tarefa 5: Arte: monstros e tabuleiro
### Tarefa 6: Telas do jogador e do mestre
### Tarefa 7: Partida de ponta a ponta
