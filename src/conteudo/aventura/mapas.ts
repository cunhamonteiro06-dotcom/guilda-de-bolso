import type { Mapa, Ponto } from '../../regras/combate-tipos'
import type { IdDeLugar } from './lugares'

/*
 * Mapas de batalha, um por lugar. Cada letra é um quadrado de 1,5 m:
 *   #  parede ou mata fechada (não passa, não vê)      t  moita alta (não passa, não vê)
 *   l  lápide   c  cova   b  muro baixo   r  rocha     f  fogueira   e  escada   x  caixotes
 *      (não passa, mas vê e atira por cima)
 *   h  onde começa um herói   m  um monstro   M  um monstro que aparece depois
 */
export interface Tabuleiro {
  tema: 'praca' | 'torre' | 'cemiterio' | 'trilha'
  desenho: string[]
}

export const MAPAS: Record<IdDeLugar, Tabuleiro> = {
  praca: {
    tema: 'praca',
    desenho: [
      '################',
      '################',
      '####..####..####',
      '###..........###',
      '#....r....r....#',
      '#..m...ff...m..#',
      '#......ff......#',
      '#....m....m....#',
      '#..r........r..#',
      '#....h.h..h....#',
      '##..h..h..h...##',
      '######....######',
    ],
  },
  torre: {
    tema: 'torre',
    desenho: [
      '##########',
      '#e......x#',
      '#........#',
      '#..m..m..#',
      '#.m....m.#',
      '#........#',
      '#x.h..h..#',
      '#..h..h.x#',
      '###.hh.###',
    ],
  },
  cemiterio: {
    tema: 'cemiterio',
    desenho: [
      '##############',
      '#.l.l..cc.l.l#',
      '#......mM....#',
      '#.l.lm...M.l.#',
      '#............#',
      '#l..l.l..l..l#',
      '#............#',
      '#.l...h..l..l#',
      '#....h.h.....#',
      '#bbbb.h.bbbbb#',
      '#####hh#######',
    ],
  },
  trilha: {
    tema: 'trilha',
    desenho: [
      '############',
      '####m.m#####',
      '###r...m####',
      '###.....t###',
      '####....####',
      '#####..r####',
      '####...#####',
      '###....#####',
      '###t...r####',
      '####....####',
      '#####.h.####',
      '####.h.h####',
      '####hh.h####',
      '############',
    ],
  },
}

const ALTOS = '#t'
const BAIXOS = 'lcbrfex'

export interface MapaPronto extends Mapa {
  id: IdDeLugar
  tema: Tabuleiro['tema']
  /** A letra de cada quadrado, para o desenho. */
  letra(x: number, y: number): string
  herois: Ponto[]
  monstros: Ponto[]
  escondidos: Ponto[]
}

const prontos = new Map<IdDeLugar, MapaPronto>()

export function mapaDe(id: IdDeLugar): MapaPronto {
  const ja = prontos.get(id)
  if (ja) return ja
  const { desenho, tema } = MAPAS[id]
  const letra = (x: number, y: number) => desenho[y]?.[x] ?? '#'
  const achar = (l: string) => desenho.flatMap((linha, y) => [...linha].flatMap((c, x) => (c === l ? [{ x, y }] : [])))
  const m: MapaPronto = {
    id, tema, letra,
    largura: desenho[0]!.length,
    altura: desenho.length,
    parede: (x, y) => ALTOS.includes(letra(x, y)),
    baixo: (x, y) => BAIXOS.includes(letra(x, y)),
    // De baixo para cima: quem entra primeiro fica na frente, mais perto do inimigo.
    herois: achar('h').sort((a, b) => a.y - b.y),
    monstros: achar('m'),
    escondidos: achar('M'),
  }
  prontos.set(id, m)
  return m
}
