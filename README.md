# Guilda de Bolso

RPG de mesa para jogar com amigos no navegador, cada um no seu celular. Uma pessoa é o mestre, que conta a história. Feito para quem nunca jogou.

**Situação:** etapa 1 de 6. A página inicial está pronta e a mesa vem nas próximas etapas. O desenho completo está em [`docs/superpowers/specs`](docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md).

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
