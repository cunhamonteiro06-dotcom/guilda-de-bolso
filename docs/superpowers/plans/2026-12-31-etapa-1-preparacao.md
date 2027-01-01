# Etapa 1: Preparação — Plano de implementação

> **Para quem executa:** use superpowers:executing-plans, tarefa por tarefa.

**Goal:** base do projeto testada e publicável, com a página inicial em pixel art no ar.

**Architecture:** site estático (Vite) no GitHub Pages, rotas por hash e Firestore como único servidor. Nesta etapa o Firestore só tem a regra que nega tudo, provada no emulador.

**Tech Stack:** Vite, React 19, TypeScript, Vitest, Playwright 1.63, Firebase 13 e emulador.

**Spec:** `docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md`

## Global Constraints

- Textos e nomes do domínio em português do Brasil.
- Crédito do SRD 5.2.1 (CC-BY-4.0) na tela "Sobre"; nenhuma marca D&D.
- Funciona a partir de 360 px; alvos de toque de 44 px; respeita `prefers-reduced-motion`.
- Nada no repositório é segredo. O `firebaseConfig` é público por natureza.
- `@playwright/test` fica em 1.63.0, a versão do navegador instalado no ambiente.

> **Mudança durante a etapa:** a paisagem desenhada por código deu lugar à praça no estilo do Pindorama (ver a seção Arte do desenho).

## Review Focus

- Link com hash desconhecido (`#/xyz`): mostra o início, não uma tela vazia.
- Página publicada em subpasta (`/guilda-de-bolso/`): imagens e scripts carregam.
- Tela de 360 px: nada passa da largura.
- Movimento reduzido: a paisagem fica parada.
- Firestore sem regra específica: toda leitura e gravação é negada.

### Tarefa 1: Projeto, rotas e página inicial

**Files:** `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/{main,App}.tsx`, `src/rota.ts`, `src/estilo.css`, `src/arte/paisagem.ts`, `src/arte/Paisagem.tsx`, `src/telas/{Inicio,Sobre}.tsx`; testes em `src/rota.test.ts` e `e2e/inicio.spec.ts`.

**Interfaces:** `type Rota = { tela: 'inicio' } | { tela: 'sobre' }`; `lerRota(hash: string): Rota`; `desenharPaisagem(ctx: CanvasRenderingContext2D, largura: number, altura: number, tempo: number): void`.

- [ ] Teste: `lerRota('')`, `'#/'` e `'#/xyz'` dão `inicio`; `'#/sobre'` dá `sobre`. Rodar e ver falhar.
- [ ] Implementar `lerRota`, as telas e a paisagem original (vila, colinas, torre do sino).
- [ ] E2E na build servida em `/guilda-de-bolso/`: título visível, "Sobre" mostra o crédito do SRD, largura do documento igual à da tela em 360 px, nenhum erro no console.
- [ ] `npm test`, `npm run build` e `npm run e2e` passam. Commit.

### Tarefa 2: Emulador e regra base

**Files:** `firebase.json`, `firestore.rules`, `testes/firestore.test.ts`, `vitest.regras.config.ts`.

- [ ] Teste: usuário anônimo e visitante sem login não leem nem gravam `mesas/ABCDEF`. Confirmar que o teste falha com regras abertas.
- [ ] Regra `allow read, write: if false`. `npm run test:regras` passa. Commit.

### Tarefa 3: Publicação

**Files:** `.github/workflows/publicar.yml`, `README.md`, `.gitignore`.

- [ ] A cada push: tipos, testes, regras, build e E2E. Em `main`, publica no GitHub Pages.
- [ ] README: como rodar, testar e publicar, e créditos. Commit.
- [ ] Criar o repositório, enviar e confirmar o workflow verde e a página no ar.
