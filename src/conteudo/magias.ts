import type { Condicao, EfeitoDeMagia, Marca } from '../regras/combate-tipos'
import type { Area } from '../regras/espaco'
import type { Atributo, TipoDeDano } from '../regras/tipos'

export type Efeito =
  /** Rola para acertar. Com vários raios, cada um é um ataque. */
  | { t: 'ataque'; dano: string; tipo: TipoDeDano; raios?: number; somaMod?: boolean; deixa?: Omit<Marca, 'de'>; }
  /** Nunca erra. */
  | { t: 'certeiro'; dano: string; tipo: TipoDeDano; dardos: number }
  /** Quem é alvo tenta resistir. */
  | {
      t: 'resistir'; atributo: Atributo; cd?: number; contra?: 'sono'
      dano?: string; tipo?: TipoDeDano; metade?: boolean
      area?: Area; soInimigos?: boolean; empurra?: number
      condicao?: Omit<Marca, 'de'>
    }
  | { t: 'cura'; dados: string }
  | { t: 'protege'; marca: EfeitoDeMagia; alvos: number }
  | { t: 'arma-espiritual'; dano: string }
  /** Vale pela história: o mestre decide o resultado. */
  | { t: 'historia' }

export interface Magia {
  nome: string
  resumo: string
  circulo: 0 | 1 | 2
  tempo: 'acao' | 'bonus'
  /** Em quadrados de 1,5 m. Zero é a própria pessoa e um é o toque. */
  alcance: number
  concentracao?: boolean
  efeito: Efeito
  /** O que cada círculo acima do mínimo acrescenta: dados, ou mais um alvo, raio ou dardo. */
  acima?: string
}

const contido: Omit<Marca, 'de'> = { id: 'contido' satisfies Condicao, repete: { atributo: 'for', cd: 13 } }

export const MAGIAS = {
  // ---- Clérigo ----
  'chama-sagrada': {
    nome: 'Chama sagrada', resumo: 'Uma luz desce sobre o inimigo: 1d8 de dano se ele não desviar.', circulo: 0, tempo: 'acao', alcance: 12,
    efeito: { t: 'resistir', atributo: 'des', dano: '1d8', tipo: 'radiante' },
  },
  orientacao: {
    nome: 'Orientação', resumo: 'Um toque que ajuda: a pessoa soma 1d4 em um teste fora da luta.', circulo: 0, tempo: 'acao', alcance: 1,
    efeito: { t: 'historia' },
  },
  luz: {
    nome: 'Luz', resumo: 'Faz um objeto brilhar como uma tocha por uma hora.', circulo: 0, tempo: 'acao', alcance: 1, efeito: { t: 'historia' },
  },
  'curar-ferimentos': {
    nome: 'Curar ferimentos', resumo: 'Cura forte pelo toque: 2d8 + Sabedoria.', circulo: 1, tempo: 'acao', alcance: 1,
    efeito: { t: 'cura', dados: '2d8' }, acima: '2d8',
  },
  'palavra-curativa': {
    nome: 'Palavra curativa', resumo: 'Cura de longe e ainda sobra a ação: 2d4 + Sabedoria. Ótima para levantar quem caiu.', circulo: 1, tempo: 'bonus', alcance: 12,
    efeito: { t: 'cura', dados: '2d4' }, acima: '2d4',
  },
  bencao: {
    nome: 'Bênção', resumo: 'Até 3 pessoas somam 1d4 nos ataques e ao resistir a perigos.', circulo: 1, tempo: 'acao', alcance: 6, concentracao: true,
    efeito: { t: 'protege', marca: 'bencao', alvos: 3 }, acima: 'alvo',
  },
  'raio-guia': {
    nome: 'Raio guia', resumo: 'Raio de luz com 4d6 de dano. O próximo ataque contra o alvo tem vantagem.', circulo: 1, tempo: 'acao', alcance: 24,
    efeito: { t: 'ataque', dano: '4d6', tipo: 'radiante', deixa: { id: 'guiado', prazo: { quem: 'autor', momento: 'fim', faltam: 2 } } }, acima: '1d6',
  },
  'escudo-da-fe': {
    nome: 'Escudo da fé', resumo: 'Um brilho protege alguém: +2 na armadura.', circulo: 1, tempo: 'bonus', alcance: 12, concentracao: true,
    efeito: { t: 'protege', marca: 'escudo-da-fe', alvos: 1 },
  },
  'arma-espiritual': {
    nome: 'Arma espiritual', resumo: 'Uma arma de luz luta ao seu lado. Ataca já e, nos próximos turnos, com a ação bônus.', circulo: 2, tempo: 'bonus', alcance: 12, concentracao: true,
    efeito: { t: 'arma-espiritual', dano: '1d8' },
  },
  auxilio: {
    nome: 'Auxílio', resumo: 'Até 3 pessoas ganham 5 pontos de vida, no total e no máximo.', circulo: 2, tempo: 'acao', alcance: 6,
    efeito: { t: 'protege', marca: 'auxilio', alvos: 3 },
  },

  // ---- Mago ----
  'raio-de-fogo': {
    nome: 'Raio de fogo', resumo: 'Lança uma chama de longe: 1d10 de dano.', circulo: 0, tempo: 'acao', alcance: 24,
    efeito: { t: 'ataque', dano: '1d10', tipo: 'fogo' },
  },
  'raio-de-gelo': {
    nome: 'Raio de gelo', resumo: 'Raio frio com 1d8 de dano. O alvo anda 3 metros a menos no próximo turno.', circulo: 0, tempo: 'acao', alcance: 12,
    efeito: { t: 'ataque', dano: '1d8', tipo: 'frio', deixa: { id: 'lento', prazo: { quem: 'autor', momento: 'inicio', faltam: 1 } } },
  },
  'maos-magicas': {
    nome: 'Mãos mágicas', resumo: 'Uma mão de luz mexe em objetos leves a até 9 metros.', circulo: 0, tempo: 'acao', alcance: 6, efeito: { t: 'historia' },
  },
  'misseis-magicos': {
    nome: 'Mísseis mágicos', resumo: 'Três dardos que nunca erram: 1d4 + 1 de dano cada. Dá para dividir entre alvos.', circulo: 1, tempo: 'acao', alcance: 24,
    efeito: { t: 'certeiro', dano: '1d4+1', tipo: 'forca', dardos: 3 }, acima: 'alvo',
  },
  'maos-flamejantes': {
    nome: 'Mãos flamejantes', resumo: 'Um leque de fogo à sua frente: 3d6 de dano, metade para quem desviar.', circulo: 1, tempo: 'acao', alcance: 0,
    efeito: { t: 'resistir', atributo: 'des', dano: '3d6', tipo: 'fogo', metade: true, area: { forma: 'cone', tamanho: 3 } }, acima: '1d6',
  },
  sono: {
    nome: 'Sono', resumo: 'Deixa inimigos próximos tontos e depois dormindo. Um golpe acorda.', circulo: 1, tempo: 'acao', alcance: 12, concentracao: true,
    efeito: { t: 'resistir', atributo: 'sab', contra: 'sono', area: { forma: 'esfera', tamanho: 1 }, soInimigos: true, condicao: { id: 'incapacitado', saiComDano: true } },
  },
  'armadura-arcana': {
    nome: 'Armadura arcana', resumo: 'Quem está sem armadura fica com 13 + Destreza de defesa por 8 horas.', circulo: 1, tempo: 'acao', alcance: 1,
    efeito: { t: 'protege', marca: 'armadura-arcana', alvos: 1 },
  },
  'onda-trovejante': {
    nome: 'Onda trovejante', resumo: 'Um estrondo à sua frente: 2d8 de dano e empurra 3 metros. Metade para quem resistir.', circulo: 1, tempo: 'acao', alcance: 0,
    efeito: { t: 'resistir', atributo: 'con', dano: '2d8', tipo: 'trovao', metade: true, area: { forma: 'onda', tamanho: 3 }, empurra: 2 }, acima: '1d8',
  },
  'raio-ardente': {
    nome: 'Raio ardente', resumo: 'Três raios de fogo, 2d6 de dano cada. Mire em um alvo ou divida.', circulo: 2, tempo: 'acao', alcance: 24,
    efeito: { t: 'ataque', dano: '2d6', tipo: 'fogo', raios: 3 }, acima: 'alvo',
  },
  despedacar: {
    nome: 'Despedaçar', resumo: 'Explosão de som: 3d8 de dano em todos na área, amigos também. Metade para quem resistir.', circulo: 2, tempo: 'acao', alcance: 12,
    efeito: { t: 'resistir', atributo: 'con', dano: '3d8', tipo: 'trovao', metade: true, area: { forma: 'esfera', tamanho: 2 } }, acima: '1d8',
  },

  // ---- Monstros ----
  teia: {
    nome: 'Teia', resumo: 'Prende alguém. No fim de cada turno, a pessoa tenta se soltar com Força.', circulo: 0, tempo: 'acao', alcance: 12,
    efeito: { t: 'resistir', atributo: 'des', cd: 13, condicao: contido },
  },
} satisfies Record<string, Magia>

export const magia = (id: string): Magia | undefined => (MAGIAS as Record<string, Magia>)[id]
