# Guilda de Bolso

RPG de mesa para jogar com amigos no navegador, cada um no seu celular. Uma pessoa é o mestre, que conta a história. Feito para quem nunca jogou.

**Situação:** etapa 4 de 6. Dá para aprender a jogar em 5 lições com treino ([guia](https://cunhamonteiro06-dotcom.github.io/guilda-de-bolso/#/guia)), criar a mesa, entrar pelo código, escolher o herói, rolar dados com todos vendo e jogar o primeiro ato da aventura, com cenas, testes e votações. O combate no mapa vem na etapa 5. O desenho completo está em [`docs/superpowers/specs`](docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md).

## Rodar no computador

Precisa de Node 22 ou mais novo. O teste das permissões também usa Java 21.

```sh
npm install
npm run dev        # só a página inicial
npm run dev:mesa   # com a mesa, usando os emuladores do Firebase
```

## Testar

| Comando | O que confere |
|---|---|
| `npm test` | Funções do jogo |
| `npm run test:regras` | Permissões do Firestore, no emulador |
| `npm run build && npm run e2e` | O site pronto, e uma mesa com um mestre e três jogadores em aparelhos separados |

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `src/regras/` | As regras, em funções puras: dados, ficha, combate, magias, descanso e a ação sugerida. Não conhecem tela nem rede. |
| `src/conteudo/` | Classes, espécies, magias, equipamento, monstros e heróis prontos. |
| `src/conteudo/aventura/` | O roteiro de "O Sino de Pedrafonte". Para criar uma cena, basta acrescentar um item: os testes conferem se os caminhos fecham. |
| `src/arte/` | O desenho das cenas, a luz e os personagens. |
| `src/mesa/` | A mesa ao vivo. É o único lugar que fala com o Firebase. |
| `src/telas/` | As telas do site. |
| `firestore.rules` | Quem pode ler e gravar cada coisa. Toda regra tem teste em `testes/`. |

Toda ação da luta passa por `executar(combate, acao, mapa)`, em `src/regras/combate.ts`. Ela devolve o novo estado e o que aconteceu, ou o motivo de não poder.

## Publicar

Cada envio roda todos os testes. Na `main`, se passarem, o site vai para o GitHub Pages. Uma única vez é preciso escolher **Settings → Pages → Source: GitHub Actions**.

## Ligar o Firebase

1. Em [console.firebase.google.com](https://console.firebase.google.com), crie um projeto. Não precisa do Analytics nem de cartão.
2. **Authentication → Método de login:** ative **Anônimo**.
3. **Firestore Database → Criar banco:** modo de produção, local `southamerica-east1` (São Paulo).
4. **Firestore Database → Regras:** apague o que estiver lá, cole o conteúdo de [`firestore.rules`](firestore.rules) e publique.
5. **Configurações do projeto → Seus apps → Web:** registre um app e copie o `firebaseConfig` para `src/mesa/config.ts`. Ele não é senha: quem protege os dados são as regras do passo 4.

Sempre que `firestore.rules` mudar, repita o passo 4.

## Versões presas de propósito

- `firebase` 12: a 13 exige Node 24.12.
- `firebase-tools` 15: a 16 exige Java 25.
- `@playwright/test` 1.63.0: acompanha o navegador do ambiente de desenvolvimento.

O `npm audit` acusa o `@grpc/grpc-js`, usado pelo Firebase somente em servidores Node. Ele não entra no site.

## Créditos

As regras adaptam o *System Reference Document 5.2.1*, da Wizards of the Coast LLC, sob a licença [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode). Projeto independente, sem ligação com a Wizards of the Coast.

A arte usa desenhos do jogo Pindorama, do mesmo autor, feitos na Higgsfield. Letras: Jersey 15 e Atkinson Hyperlegible (SIL OFL 1.1).
