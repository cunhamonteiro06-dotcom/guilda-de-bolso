# Etapa 2: Regras e conteúdo — Plano de implementação

> **Para quem executa:** use superpowers:executing-plans, tarefa por tarefa.

**Goal:** motor de regras puro e testado, mais as classes, magias, monstros e os 8 heróis prontos.

**Architecture:** funções puras em `src/regras/`, sem tela, rede nem relógio. Quem chama entrega os dados já rolados ou uma função `Sorteio`, então todo teste tem resultado fixo. O conteúdo em `src/conteudo/` são dados tipados, conferidos por testes.

**Tech Stack:** TypeScript e Vitest.

**Spec:** `docs/superpowers/specs/2026-12-31-guilda-de-bolso-design.md`

## Global Constraints

- SRD 5.2.1 simplificado, textos próprios em português, níveis 1 a 3, magias de 1º e 2º círculo.
- Distâncias em quadrados de 1,5 m (deslocamento 9 m = 6 quadrados). Diagonal custa 1.
- Identificadores em português, sem acento. Textos da tela com acento.
- Nada aqui importa de `react`, `firebase` ou `src/arte`.
- Só criaturas do SRD. Ficam fora: agarrar, ataque de oportunidade, carga, componentes, multiclasse.

## Review Focus

- 20 natural com modificador ruim ainda acerta; 1 natural com modificador alto ainda erra.
- Vantagem e desvantagem juntas se anulam, não importa quantas fontes.
- Cura em quem está caído acorda e zera os testes contra a morte; cura não passa do máximo.
- Dano que derruba com sobra igual ou maior que o PV máximo mata na hora.
- Magia sem espaço, alvo fora do alcance ou ação já usada: recusa com motivo em português, sem mudar nada.

### Tarefa 1: Dados e testes

**Files:** `src/regras/dados.ts`, `src/regras/testes.ts` e seus `.test.ts`.

**Interfaces:**
- `type Sorteio = (lados: number) => number`
- `lerDados(texto: string): { qtd: number; lados: number; bonus: number }` para `"2d6+3"`, `"1d4"`, `"5"`
- `rolar(texto: string, sortear: Sorteio, critico?: boolean): { dados: number[]; bonus: number; total: number }` (crítico dobra os dados, não o bônus)
- `type Vantagem = 'normal' | 'vantagem' | 'desvantagem'`; `somarVantagens(...v: Vantagem[]): Vantagem`
- `rolarD20(v: Vantagem, sortear: Sorteio): { dados: number[]; valor: number }`
- `modificador(atributo: number): number`
- `resolverTeste({ d20, bonus, cd }): { total, passou, conta }`, com `conta` igual a `"14 + 3 = 17"`

### Tarefa 2: Ficha

**Files:** `src/regras/ficha.ts`, `src/conteudo/{classes,especies,pericias,armas,armaduras}.ts`.

**Interfaces:** `interface Personagem` (o que se grava) e `calcularFicha(p: Personagem): Ficha` (o que se deduz: modificadores, CA, PV máximo, perícias, ataques, CD e ataque de magia, deslocamento, espaços).

- Valores conferidos à mão para um herói de cada classe nos níveis 1, 2 e 3.

### Tarefa 3: Combate

**Files:** `src/regras/combate.ts`, `src/regras/condicoes.ts`.

**Interfaces:** `interface Combatente` (jogador ou monstro), `interface Combate { rodada, vez, ordem, combatentes, gasto }`, `iniciarCombate`, `passarVez`, `mover`, `atacar`, `aplicarDano`, `curar`, `testeContraMorte`. Cada uma devolve `{ ok: true, combate, eventos } | { ok: false, motivo }` e nunca altera o que recebeu.

### Tarefa 4: Magias e habilidades

**Files:** `src/conteudo/magias.ts`, `src/conteudo/habilidades.ts`, `src/regras/magia.ts`.

**Interfaces:** `lancarMagia(combate, { autor, magia, circulo, alvos }, sortear)`, `usarHabilidade(...)`, `descansar(p, 'curto' | 'longo', sortear)`.

### Tarefa 5: Monstros e heróis prontos

**Files:** `src/conteudo/monstros.ts`, `src/conteudo/herois.ts`, `src/regras/partida.test.ts`.

- 10 monstros, 8 heróis, e uma luta inteira simulada com semente fixa: termina, ninguém fica com PV fora dos limites, e a mesma semente repete a mesma luta.

### Tarefa 6: Ação sugerida (acrescentada durante a etapa)

**Files:** `src/regras/sugestao.ts`.

**Interfaces:** `sugerir(combate: Combate, mapa: Mapa): Acao`. Move os monstros para o mestre e serve de dica para o jogador. As lutas simuladas usam a mesma função, então ela também mede o equilíbrio.

Medida com 4 heróis prontos, 200 lutas de cada: fáceis e médias de nível 1, 100% de vitórias; mortos-vivos de nível 2 e o chefe de nível 3, 97%, com cerca de 2 quedas por luta.
