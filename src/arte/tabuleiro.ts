import type { MapaPronto } from '../conteudo/aventura/mapas'
import { prepararCena, type Cena, type Coisa, type Luz } from './cena'
import type { Folha } from './folhas'
import { apagar, chaoDaMata, RASTEIRAS, sortear, TERRA } from './lugares/comum'
import { cova, lapide, lanterna, muro, pedraDoCasarao, sombrear } from './lugares/objetos'
import { acender, torre } from './lugares/praca'
import { mancha, novaTela, px, sorte, vezes, type Cor, type Quadro } from './pixel'

/** Lado de um quadrado, em pontos do desenho. */
export const CASA = 24
/** O ponto do chão onde a peça apoia os pés. */
export const pe = (x: number, y: number) => ({ x: x * CASA + CASA / 2, y: y * CASA + CASA - 5 })

const CAPIM: Cor[] = [[62, 84, 58], [74, 98, 66], [90, 114, 72]]

/** Chão de cada tema. `n` é uma mancha suave de 0 a 1 e `grao` muda a cada ponto. */
const CHAO: Record<MapaPronto['tema'], (x: number, y: number, n: number, grao: number) => Cor> = {
  praca: (_x, _y, n, grao) => vezes(TERRA, (0.94 + grao * 0.12) * (n < 0.34 ? 0.88 : n > 0.66 ? 1.07 : 1)),
  trilha: (_x, _y, n, grao) => (n > 0.66 ? CAPIM[grao > 0.5 ? 1 : 0]! : vezes(TERRA, (0.82 + grao * 0.14) * (n < 0.34 ? 0.86 : 1))),
  cemiterio: (_x, _y, n, grao) => CAPIM[n + (grao - 0.5) * 0.4 > 0.62 ? 2 : n > 0.38 ? 1 : 0]!,
  torre: (x, y, _n, grao) => {
    const fila = Math.floor(y / 12)
    const lx = (x + fila * 9) % 24
    const junta = lx < 1 || y % 12 < 1
    return vezes([128, 126, 120], (junta ? 0.55 : 0.86 + sorte(Math.floor((x + fila * 9) / 24), fila, 6) * 0.24) * (0.95 + grao * 0.1))
  },
}

function paredeDaTorre(folha: Folha, largura: number): Quadro {
  const [c, g] = novaTela(largura, 46)
  pedraDoCasarao(g, folha, 0, 0, largura, 46)
  px(g, '#a9c4cf', largura * 0.68, 8, 7, 22)
  px(g, '#dcecf0', largura * 0.68 + 2, 10, 3, 18)
  sombrear(g, (_x, y) => 0.45 + (y / 46) * 0.6)
  return { c, ox: 0, oy: 46 }
}

function escada(): Quadro {
  const [c, g] = novaTela(22, 54)
  for (let i = 0; i < 7; i++) { px(g, '#2a1b14', 2, 5 + i * 7, 18, 3); px(g, '#8a5f3e', 2, 4 + i * 7, 18, 2) }
  for (const x of [1, 18]) { px(g, '#2a1b14', x - 1, 0, 5, 54); px(g, '#8a6240', x, 0, 3, 54) }
  return { c, ox: 11, oy: 52 }
}

function montar(folha: Folha, m: MapaPronto): Cena {
  const coisas: Coisa[] = []
  const luzes: Luz[] = []
  const mataFechada = m.tema !== 'torre'
  const por = (q: Quadro, x: number, y: number, sombra = 0) => coisas.push({ x, y, quadros: [q], sombra })
  const aberta = (x: number, y: number) => x >= 0 && y >= 0 && x < m.largura && y < m.altura && m.letra(x, y) !== '#'

  for (let y = 0; y < m.altura; y++) for (let x = 0; x < m.largura; x++) {
    const l = m.letra(x, y)
    const p = pe(x, y)
    const s = x * 31 + y * 17
    const inicio = (c: string) => l === c && m.letra(x - 1, y) !== c && m.letra(x, y - 1) !== c
    if (l === '#' && mataFechada) {
      if (m.tema === 'praca' && y < 3) continue // ali ficam as casas
      // Uma copa só pode subir se não houver ninguém para esconder nas linhas de cima.
      const tampa = [1, 2, 3, 4].some((d) => [-1, 0, 1].some((e) => aberta(x + e, y - d)))
      const borda = [-1, 0, 1].some((e) => [-1, 0, 1].some((d) => aberta(x + e, y + d)))
      const naFrenteDasCasas = m.tema === 'praca' && y < 7
      if (!tampa && !naFrenteDasCasas && sorte(s, 1, 7) > 0.25) por(sortear(folha, sorte(s, 2, 7) > 0.8 ? 'jatoba' : 'arvore', sorte(s, 3, 7)), p.x + (sorte(s, 4, 7) - 0.5) * 12, p.y, 12)
      if (borda || tampa || naFrenteDasCasas) por(sortear(folha, RASTEIRAS[Math.floor(sorte(s, 5, 7) * 5)]!, sorte(s, 6, 7)), p.x + (sorte(s, 7, 7) - 0.5) * 8, p.y + 3, 9)
    } else if (l === 't') {
      por(folha.moita[0]!, p.x - 5, p.y - 2, 10)
      por(folha.moita[2]!, p.x + 5, p.y + 3, 10)
    } else if (l === 'r') por(folha.rocha[s % 2]!, p.x, p.y + 2, 12)
    else if (l === 'l') por(lapide((s % 3) as 0 | 1 | 2, s), p.x, p.y, 8)
    else if (inicio('c')) por(cova(), p.x + 20, p.y - 4)
    else if (l === 'b') por(muro(folha, CASA), p.x, p.y)
    else if (l === 'e') por(escada(), p.x, p.y)
    else if (l === 'x') por([folha.balde[0]!, folha.balde[1]!, folha.lenha[0]!][s % 3]!, p.x, p.y + 1, 9)
    else if (inicio('f')) {
      coisas.push({ x: p.x + CASA / 2, y: p.y + CASA - 4, quadros: folha.fogo, qps: 9 })
      luzes.push({ x: p.x + CASA / 2, y: p.y + 12, raio: 150, forca: 0.9 })
    }
  }

  const L = m.largura * CASA
  if (m.tema === 'praca') {
    por(acender(folha.cabana[0]!, [[16, 83, 29, 95], [61, 83, 74, 95]]), 50, 3 * CASA - 2)
    por(torre(folha), L / 2, 3 * CASA - 2)
    por(acender(folha.casa[0]!, [[22, 107, 34, 122], [88, 107, 99, 122]]), L - 46, 3 * CASA - 2)
  }
  if (m.tema === 'torre') {
    coisas.push({ x: 0, y: CASA, quadros: [paredeDaTorre(folha, L)] })
    luzes.push({ x: L * 0.7, y: 40, raio: 90, forca: 0.5, fria: true }, { x: L / 2, y: m.altura * CASA * 0.62, raio: 150, forca: 0.6 })
  }
  if (m.tema === 'cemiterio') {
    por(lanterna(), 3.5 * CASA, 8.9 * CASA)
    luzes.push({ x: 3.5 * CASA, y: 8.6 * CASA, raio: 110, forca: 0.6 }, { x: 8 * CASA, y: 2 * CASA, raio: 130, forca: 0.35, fria: true })
  }
  if (m.tema === 'trilha') luzes.push({ x: L / 2, y: m.altura * CASA - 40, raio: 130, forca: 0.55 }, { x: L / 2, y: 40, raio: 110, forca: 0.3, fria: true })

  return {
    coisas: coisas.map((c) => ({ ...c, x: Math.round(c.x), y: Math.round(c.y) })),
    luzes,
    chao(x, y) {
      const grao = sorte(x, y, 5)
      const n = mancha(x / 17, y / 15, 14) + (sorte(x >> 1, y >> 1, 3) - 0.5) * 0.16
      // A beirada da mata avança e recua um pouco, para não parecer um quadriculado.
      const j = mataFechada ? (mancha(x / 8, y / 8, 91) - 0.5) * 13 : 0
      const l = m.letra(Math.floor((x + j) / CASA), Math.floor((y + j * 0.7) / CASA))
      if (l === '#') return mataFechada ? chaoDaMata(x, y) : [9, 13, 15]
      return apagar(CHAO[m.tema](x, y, n, grao))
    },
    ambiente: [126, 138, 152],
    nevoa: m.tema === 'cemiterio' ? 0.7 : 0.35,
    dentro: m.tema === 'torre',
    foco: { x: 0, y: 0 },
    vagas: [],
  }
}

/** O tabuleiro inteiro, pronto para pintar com as peças por cima. */
export function prepararTabuleiro(folha: Folha, m: MapaPronto) {
  const largura = m.largura * CASA
  const altura = m.altura * CASA
  return { largura, altura, pintar: prepararCena(montar(folha, m), { x: largura / 2, y: altura / 2, largura, altura }) }
}
