import type { Condicao, TipoDeCriatura, Traco } from '../regras/combate-tipos'
import type { Trata } from '../regras/concordancia'
import type { Ataque, Atributo, PorAtributo, TipoDeDano } from '../regras/tipos'

export interface Monstro {
  id: string
  nome: string
  /** Sem isso, é "ele". */
  trata?: Trata
  /** O que o mestre precisa saber em uma frase. */
  tatica: string
  tipo: TipoDeCriatura
  /** Nível de desafio: 1 é uma boa luta para 4 heróis de nível 1. */
  desafio: number
  pv: number
  ca: number
  atributos: PorAtributo
  /** Salvaguardas melhores que o atributo puro. */
  treino?: Atributo[]
  deslocamento: number
  furtividade?: number
  ataques: Ataque[]
  ataquesPorAcao?: number
  magias?: string[]
  usos?: Record<string, number>
  tracos?: Traco[]
  resiste?: TipoDeDano[]
  imune?: TipoDeDano[]
  vulneravel?: TipoDeDano[]
  imuneACondicao?: Condicao[]
}

const perto = (id: string, nome: string, bonus: number, dano: string, tipo: TipoDeDano, mais: Partial<Ataque> = {}): Ataque => ({
  id, nome, bonus, dano, tipo, alcance: 1, ...mais,
})
const tiro = (id: string, nome: string, bonus: number, dano: string, tipo: TipoDeDano, alcance: number, longo: number, mais: Partial<Ataque> = {}): Ataque => ({
  id, nome, bonus, dano, tipo, alcance, longo, distancia: true, ...mais,
})

const LISTA: Monstro[] = [
  {
    id: 'rato-gigante', nome: 'Rato gigante', tipo: 'fera', desafio: 0.125, pv: 7, ca: 13, deslocamento: 6,
    tatica: 'Ataca em bando, sempre o mesmo alvo. Foge quando sobra sozinho.',
    atributos: { for: 7, des: 16, con: 11, int: 2, sab: 10, car: 4 }, treino: ['des'],
    ataques: [perto('mordida', 'Mordida', 5, '1d4+3', 'perfurante')], tracos: ['tatica-de-bando'],
  },
  {
    id: 'goblin', nome: 'Goblin', tipo: 'humanoide', desafio: 0.25, pv: 10, ca: 15, deslocamento: 6, furtividade: 6,
    tatica: 'Atira de longe, esconde-se e evita luta justa.',
    atributos: { for: 8, des: 15, con: 10, int: 10, sab: 8, car: 8 },
    ataques: [perto('cimitarra', 'Cimitarra', 4, '1d6+2', 'cortante'), tiro('arco-curto', 'Arco curto', 4, '1d6+2', 'perfurante', 16, 64)],
  },
  {
    id: 'chefe-goblin', nome: 'Chefe goblin', tipo: 'humanoide', desafio: 1, pv: 21, ca: 17, deslocamento: 6, furtividade: 6,
    tatica: 'Fica atrás dos outros e ataca duas vezes. Propõe um acordo se estiver perdendo.',
    atributos: { for: 10, des: 15, con: 10, int: 10, sab: 8, car: 10 }, ataquesPorAcao: 2,
    ataques: [perto('cimitarra', 'Cimitarra', 4, '1d6+2', 'cortante'), tiro('arco-curto', 'Arco curto', 4, '1d6+2', 'perfurante', 16, 64)],
  },
  {
    id: 'bandido', nome: 'Bandido', tipo: 'humanoide', desafio: 0.125, pv: 11, ca: 12, deslocamento: 6,
    tatica: 'Quer o ouro, não a morte. Rende-se com pouca vida.',
    atributos: { for: 11, des: 12, con: 12, int: 10, sab: 10, car: 10 },
    ataques: [perto('cimitarra', 'Cimitarra', 3, '1d6+1', 'cortante'), tiro('besta', 'Besta leve', 3, '1d8+1', 'perfurante', 16, 64)],
  },
  {
    id: 'lobo', nome: 'Lobo', tipo: 'fera', desafio: 0.25, pv: 11, ca: 12, deslocamento: 8, furtividade: 4,
    tatica: 'Cerca quem está isolado. A mordida derruba.',
    atributos: { for: 14, des: 15, con: 12, int: 3, sab: 12, car: 6 },
    ataques: [perto('mordida', 'Mordida', 4, '1d6+2', 'perfurante', { aoAcertar: 'derruba' })], tracos: ['tatica-de-bando'],
  },
  {
    id: 'esqueleto', nome: 'Esqueleto', tipo: 'morto-vivo', desafio: 0.25, pv: 13, ca: 14, deslocamento: 6,
    tatica: 'Obedece ordens simples. Maça e cajado quebram seus ossos com facilidade.',
    atributos: { for: 10, des: 16, con: 15, int: 6, sab: 8, car: 5 },
    ataques: [perto('espada-curta', 'Espada curta', 5, '1d6+3', 'perfurante'), tiro('arco-curto', 'Arco curto', 5, '1d6+3', 'perfurante', 16, 64)],
    vulneravel: ['contundente'], imune: ['veneno'], imuneACondicao: ['envenenado'], tracos: ['nao-dorme'],
  },
  {
    id: 'zumbi', nome: 'Zumbi', tipo: 'morto-vivo', desafio: 0.25, pv: 15, ca: 8, deslocamento: 4,
    tatica: 'Lento, vai sempre no mais próximo. Costuma se levantar de novo.',
    atributos: { for: 13, des: 6, con: 16, int: 3, sab: 6, car: 5 }, treino: ['sab'],
    ataques: [perto('pancada', 'Pancada', 3, '1d8+1', 'contundente')],
    imune: ['veneno'], imuneACondicao: ['envenenado'], tracos: ['fortitude-morta-viva', 'nao-dorme'],
  },
  {
    id: 'aranha-gigante', nome: 'Aranha gigante', trata: 'ela', tipo: 'fera', desafio: 1, pv: 26, ca: 14, deslocamento: 6, furtividade: 7,
    tatica: 'Prende alguém na teia e morde quem não consegue fugir.',
    atributos: { for: 14, des: 16, con: 12, int: 2, sab: 11, car: 4 },
    ataques: [perto('picada', 'Picada', 5, '1d8+3', 'perfurante', { extra: { dano: '2d6', tipo: 'veneno' } })],
    magias: ['teia'], usos: { teia: 1 },
  },
  {
    id: 'carnical', nome: 'Carniçal', tipo: 'morto-vivo', desafio: 1, pv: 22, ca: 12, deslocamento: 6,
    tatica: 'A garra paralisa. Depois morde quem não pode se mexer.',
    atributos: { for: 13, des: 15, con: 10, int: 7, sab: 10, car: 6 }, ataquesPorAcao: 1,
    ataques: [
      perto('garra', 'Garra', 4, '1d4+2', 'cortante', { aoAcertar: 'paralisa' }),
      perto('mordida', 'Mordida', 4, '1d6+2', 'perfurante', { extra: { dano: '1d6', tipo: 'necrotico' } }),
    ],
    imune: ['veneno'], imuneACondicao: ['envenenado'], tracos: ['nao-dorme'],
  },
  {
    id: 'ogro', nome: 'Ogro', tipo: 'gigante', desafio: 2, pv: 68, ca: 11, deslocamento: 8,
    tatica: 'Forte e burro. Bate em quem o provocou por último.',
    atributos: { for: 19, des: 8, con: 16, int: 5, sab: 7, car: 7 },
    ataques: [perto('clava', 'Clava enorme', 6, '2d8+4', 'contundente'), tiro('azagaia', 'Azagaia', 6, '2d6+4', 'perfurante', 6, 24)],
  },
  {
    id: 'inumano', nome: 'Inumano', tipo: 'morto-vivo', desafio: 3, pv: 82, ca: 14, deslocamento: 6,
    tatica: 'Guerreiro morto que ainda pensa. Ataca duas vezes e manda os zumbis na frente.',
    atributos: { for: 15, des: 14, con: 16, int: 10, sab: 13, car: 15 }, ataquesPorAcao: 2,
    ataques: [
      perto('espada-sombria', 'Espada sombria', 4, '1d8+2', 'cortante', { extra: { dano: '1d8', tipo: 'necrotico' } }),
      tiro('arco-sombrio', 'Arco sombrio', 4, '1d8+2', 'perfurante', 30, 120, { extra: { dano: '1d8', tipo: 'necrotico' } }),
    ],
    resiste: ['necrotico'], imune: ['veneno'], imuneACondicao: ['envenenado'], tracos: ['nao-dorme'],
  },
]

export const MONSTROS: Record<string, Monstro> = Object.fromEntries(LISTA.map((m) => [m.id, m]))

export function monstro(id: string): Monstro {
  const m = MONSTROS[id]
  if (!m) throw new Error(`Monstro desconhecido: ${id}`)
  return m
}
