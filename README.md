# Guilda de Bolso

RPG de mesa para jogar com amigos no navegador, cada um no seu celular. Uma pessoa é o mestre, que conta a história. Feito para quem nunca jogou.

**Situação:** etapa 2 de 6. A página inicial e as regras do jogo estão prontas. A mesa ao vivo vem na etapa 3. O desenho completo está em [`docs/superpowers/specs`](docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md).

## Rodar no computador

Precisa de Node 22 ou mais novo. O teste das permissões também usa Java 21.

```sh
npm install
npm run dev
```

## Testar

| Comando | O que confere |
|---|---|
| `npm test` | Funções do jogo |
| `npm run test:regras` | Permissões do Firestore, no emulador |
| `npm run build && npm run e2e` | O site pronto, em tela de celular e de computador |

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `src/regras/` | As regras, em funções puras: dados, ficha, combate, magias, descanso e a ação sugerida. Não conhecem tela nem rede. |
| `src/conteudo/` | Classes, espécies, magias, equipamento, monstros e heróis prontos. |
| `src/arte/` | O desenho das cenas, a luz e os personagens. |
| `src/telas/` | As telas do site. |

Toda ação da luta passa por `executar(combate, acao, mapa)`, em `src/regras/combate.ts`. Ela devolve o novo estado e o que aconteceu, ou o motivo de não poder.

## Publicar

Cada envio roda todos os testes. Na `main`, se passarem, o site vai para o GitHub Pages. Uma única vez é preciso escolher **Settings → Pages → Source: GitHub Actions**.

## Versões presas de propósito

- `firebase` 12: a 13 exige Node 24.12.
- `firebase-tools` 15: a 16 exige Java 25.
- `@playwright/test` 1.63.0: acompanha o navegador do ambiente de desenvolvimento.

O `npm audit` acusa o `@grpc/grpc-js`, usado pelo Firebase somente em servidores Node. Ele não entra no site.

## Créditos

As regras adaptam o *System Reference Document 5.2.1*, da Wizards of the Coast LLC, sob a licença [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode). Projeto independente, sem ligação com a Wizards of the Coast.

A arte usa desenhos do jogo Pindorama, do mesmo autor, feitos na Higgsfield. Letras: Jersey 15 e Atkinson Hyperlegible (SIL OFL 1.1).
