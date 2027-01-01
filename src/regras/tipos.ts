import type { Trata } from './concordancia'

export const ATRIBUTOS = ['for', 'des', 'con', 'int', 'sab', 'car'] as const
export type Atributo = (typeof ATRIBUTOS)[number]
export type PorAtributo = Record<Atributo, number>

export type Nivel = 1 | 2 | 3
export type Classe = 'guerreiro' | 'ladino' | 'clerigo' | 'mago'
export type Especie = 'humano' | 'elfo' | 'anao' | 'pequenino'

export type Pericia =
  | 'acrobacia' | 'adestrar' | 'arcanismo' | 'atletismo' | 'atuacao' | 'enganacao'
  | 'furtividade' | 'historia' | 'intimidacao' | 'intuicao' | 'investigacao' | 'medicina'
  | 'natureza' | 'percepcao' | 'persuasao' | 'prestidigitacao' | 'religiao' | 'sobrevivencia'

export type TipoDeDano =
  | 'cortante' | 'perfurante' | 'contundente' | 'fogo' | 'frio' | 'forca'
  | 'necrotico' | 'radiante' | 'trovao' | 'veneno'

/** Um ataque pronto para usar, com as contas já feitas. */
export interface Ataque {
  id: string
  nome: string
  bonus: number
  dano: string
  tipo: TipoDeDano
  /** Em quadrados de 1,5 m. */
  alcance: number
  /** Até aqui dá para tentar, com desvantagem. */
  longo?: number
  distancia?: boolean
  /** Arma leve ou de tiro: serve para o Ataque Furtivo. */
  sutil?: boolean
  /** Dano de outro tipo que entra junto. */
  extra?: { dano: string; tipo: TipoDeDano }
  /** O que acontece com quem é atingido. */
  aoAcertar?: 'derruba' | 'paralisa'
}

/** A aparência do boneco. Cada número escolhe uma opção de src/arte/herois.ts. */
export interface Visual {
  pele: number
  cabelo: number
  /** Cor da roupa. */
  cor: number
  barba: boolean
}

export interface Conjuracao {
  atributo: Atributo
  mod: number
  cd: number
  ataque: number
}

/** O que se grava de um herói. O resto é calculado por `calcularFicha`. */
export interface Personagem {
  nome: string
  classe: Classe
  especie: Especie
  nivel: Nivel
  atributos: PorAtributo
  pericias: Pericia[]
  /** Perícias em que o bônus de treino conta em dobro. */
  especialidades: Pericia[]
  armas: string[]
  armadura: string | null
  escudo: boolean
  visual: Visual
  trata: Trata
  historia: string

  pv: number
  /** Espaços de magia que ainda restam, de 1º e de 2º círculo. */
  espacos: [number, number]
  /** Usos que restam de cada habilidade. */
  usos: Record<string, number>
  pocoes: number
}

export interface Ficha {
  modificadores: PorAtributo
  salvaguardas: PorAtributo
  pericias: Record<Pericia, number>
  pvMax: number
  ca: number
  iniciativa: number
  deslocamento: number
  ataques: Ataque[]
  conjuracao?: Conjuracao
  espacosMax: [number, number]
  usosMax: Record<string, number>
  magias: string[]
  habilidades: string[]
}
