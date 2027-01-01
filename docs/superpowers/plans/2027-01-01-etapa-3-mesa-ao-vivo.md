# Etapa 3: Mesa e ficha ao vivo — Plano de implementação

> **Para quem executa:** use superpowers:executing-plans, tarefa por tarefa.

**Goal:** criar uma mesa, entrar pelo código, escolher o herói, usar a ficha e rolar dados, com todos vendo na hora.

**Architecture:** login anônimo e Firestore. As permissões moram em `firestore.rules`. `src/mesa/` é o único lugar que fala com o Firebase; as telas recebem dados prontos. O Firebase só é baixado quando alguém abre uma mesa.

**Tech Stack:** Firebase 12 (Auth e Firestore), React 19, emulador, Vitest e Playwright.

**Spec:** `docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md`

## Global Constraints

- Sem `firebaseConfig`, o site publicado mostra só a página inicial, como hoje. O modo `emulador` liga a mesa nos testes.
- Código da mesa: 6 letras de `ABCDEFGHJKMNPQRSTUVWXYZ` (sem I, L e O). Chave do mestre: 12 letras em 3 grupos.
- Mesas não podem ser listadas. Textos gravados têm tamanho máximo nas regras.
- Toques de 44 px, 360 px de largura, texto em português.

## Dados em `mesas/{codigo}`

| Caminho | Conteúdo | Lê | Grava |
|---|---|---|---|
| (raiz) | `nome, criador, trancada, criadaEm` | quem tem o código | mestre |
| `segredos/chave` | `valor` | mestre | só na criação |
| `mestres/{uid}` | `chave` | a própria pessoa | quem cria a mesa ou sabe a chave |
| `jogadores/{uid}` | `nome, removido, entrouEm` | membros | a própria pessoa; o mestre remove |
| `personagens/{id}` | `Personagem` + `dono` | membros | o dono e o mestre |
| `registro/{id}` | `autor, nome, tipo, titulo, texto, valor, d20, destaque, em` | membros | membros só acrescentam |

## Review Focus

- Quem acabou de entrar não pode receber "sem permissão" por ler antes de a entrada ser gravada.
- Recarregar a página mantém a pessoa na mesa, com o mesmo herói.
- Código digitado com minúsculas, espaço ou hífen funciona.
- Dois toques seguidos em − ou + na vida contam os dois e não passam de 0 nem do máximo.
- Quem foi removido ou achou a mesa trancada vê o motivo, não uma tela vazia.

### Tarefa 1: Regras de acesso
`firestore.rules`, `testes/firestore.test.ts`. Cada linha da tabela acima tem um teste que permite e um que nega.

### Tarefa 2: Serviço da mesa
`src/mesa/{codigo,firebase,config,mesa,useMesa,lancamento}.ts`.
- `gerarCodigo()`, `lerCodigo(texto): string | null`, `gerarChave()`
- `criarMesa(nome)`, `entrar(codigo, nome)`, `assumirMestre(codigo, chave)`, `escolherHeroi`, `mudarVida`, `registrar`, `descansarTodos`, `entregar`, `remover`, `trancar`
- `useMesa(codigo): Mesa`, uma união: `carregando | inexistente | fora | trancada | removido | erro | dentro`
- `lancarD20({ titulo, bonus, vantagem, sorte }, sortear)` e `lancarDados(...)` devolvem `Lancamento`, pronto para mostrar e gravar

### Tarefa 3: Telas
`src/telas/mesa/`: `Criar`, `Entrar`, `EscolherHeroi`, `Jogador`, `Mestre`, `Rolagem`, `Registro`.

### Tarefa 4: Partida de ponta a ponta
`e2e/mesa.spec.ts`: 1 mestre e 3 jogadores em telas de celular, com recarga no meio, troca de aparelho e remoção.
