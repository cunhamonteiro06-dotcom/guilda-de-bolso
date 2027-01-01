import type { TipoDeDano } from '../regras/tipos'

export interface Arma {
  nome: string
  dano: string
  tipo: TipoDeDano
  /** Usa Destreza no lugar de Força se for melhor. */
  acuidade?: boolean
  /** Arco ou besta: sempre Destreza. */
  tiro?: [perto: number, longe: number]
  /** Dá para lançar: também ataca de longe. */
  arremesso?: [perto: number, longe: number]
  duasMaos?: boolean
}

// Distâncias em quadrados de 1,5 m.
export const ARMAS = {
  'espada-longa': { nome: 'Espada longa', dano: '1d8', tipo: 'cortante' },
  'espada-grande': { nome: 'Espada grande', dano: '2d6', tipo: 'cortante', duasMaos: true },
  'machado-grande': { nome: 'Machado grande', dano: '1d12', tipo: 'cortante', duasMaos: true },
  azagaia: { nome: 'Azagaia', dano: '1d6', tipo: 'perfurante', arremesso: [6, 24] },
  machadinha: { nome: 'Machadinha', dano: '1d6', tipo: 'cortante', arremesso: [4, 12] },
  'espada-curta': { nome: 'Espada curta', dano: '1d6', tipo: 'perfurante', acuidade: true },
  rapieira: { nome: 'Rapieira', dano: '1d8', tipo: 'perfurante', acuidade: true },
  adaga: { nome: 'Adaga', dano: '1d4', tipo: 'perfurante', acuidade: true, arremesso: [4, 12] },
  'arco-curto': { nome: 'Arco curto', dano: '1d6', tipo: 'perfurante', tiro: [16, 64], duasMaos: true },
  besta: { nome: 'Besta leve', dano: '1d8', tipo: 'perfurante', tiro: [16, 64], duasMaos: true },
  maca: { nome: 'Maça', dano: '1d6', tipo: 'contundente' },
  cajado: { nome: 'Cajado', dano: '1d6', tipo: 'contundente' },
} satisfies Record<string, Arma>

export interface Armadura {
  nome: string
  base: number
  /** Quanto de Destreza ainda ajuda. Sem isso, ajuda toda. */
  maxDes?: number
  /** Faz barulho: desvantagem em Furtividade. */
  barulhenta?: boolean
}

export const ARMADURAS = {
  couro: { nome: 'Armadura de couro', base: 11 },
  'couro-batido': { nome: 'Couro batido', base: 12 },
  camisao: { nome: 'Camisão de malha', base: 13, maxDes: 2 },
  'cota-de-malha': { nome: 'Cota de malha', base: 16, maxDes: 0, barulhenta: true },
} satisfies Record<string, Armadura>

export const ESCUDO = 2

export const arma = (id: string): Arma => {
  const a = (ARMAS as Record<string, Arma>)[id]
  if (!a) throw new Error(`Arma desconhecida: ${id}`)
  return a
}

export const armadura = (id: string): Armadura => {
  const a = (ARMADURAS as Record<string, Armadura>)[id]
  if (!a) throw new Error(`Armadura desconhecida: ${id}`)
  return a
}
