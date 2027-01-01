import type { Cena, Coisa } from '../cena'
import type { Folha } from '../folhas'
import { mancha, novaTela, px, sorte, vezes, type Cor, type Quadro } from '../pixel'
import { apagar } from './comum'
import { lanterna, pedraDoCasarao, sombrear } from './objetos'

const MEIA_LARGURA = 92
const FUNDO = -52 // onde o chão encontra a parede
const FRENTE = 58

function chao(x: number, y: number): Cor {
  if (Math.abs(x) > MEIA_LARGURA || y < FUNDO || y > FRENTE) return [7, 11, 13]
  const grao = sorte(x, y, 5)
  const fila = Math.floor((y + 600) / 12)
  const lx = (((x + 600 + fila * 9) % 20) + 20) % 20
  const bloco = Math.floor((x + 600 + fila * 9) / 20)
  const junta = lx < 1 || (y + 600) % 12 < 1
  let k = junta ? 0.5 : 0.84 + sorte(bloco, fila, 6) * 0.26
  // o círculo limpo onde caía a sombra do sino, com a borda gravada
  const r = Math.hypot(x, (y - 6) * 1.5)
  if (r < 34) k *= 1.22
  else if (mancha(x / 12, y / 9, 31) + grao * 0.2 > 0.62) k *= 0.8 // pó
  if (Math.abs(r - 34) < 1.6) k = Math.floor(Math.atan2(y - 6, x) * 9) % 2 ? 0.42 : 0.66
  if (Math.abs(x) > MEIA_LARGURA - 5 || y < FUNDO + 6) k *= 0.7
  return apagar(vezes([124, 122, 116], k * (0.95 + grao * 0.1)))
}

function parede(folha: Folha): Quadro {
  const L = MEIA_LARGURA * 2 + 20
  const A = 92
  const [c, g] = novaTela(L, A)
  pedraDoCasarao(g, folha, 0, 0, L, A)
  // fresta, por onde entra a lua
  px(g, '#3a4142', 144, 22, 13, 32)
  px(g, '#a9c4cf', 146, 24, 9, 28)
  px(g, '#dcecf0', 148, 26, 4, 22)
  // escada rente à parede, com um degrau faltando
  for (let i = 0; i < 12; i++) {
    const y = A - 6 - i * 8
    if (i !== 5) { px(g, '#2a1b14', 27, y + 1, 21, 3); px(g, '#8a5f3e', 27, y, 21, 2) }
  }
  for (const x of [25, 48]) { px(g, '#2a1b14', x - 1, 0, 5, A); px(g, '#76502f', x, 0, 3, A); px(g, '#9a6d45', x, 0, 1, A) }
  for (let i = 0; i < 40; i++) px(g, sorte(i, 1, 9) > 0.5 ? '#48663a' : '#39522f', 170 + sorte(i, 2, 9) * 30, A - 2 - sorte(i, 3, 9) ** 2 * 60, 3)
  sombrear(g, (x, y) => (0.42 + (y / A) * 0.62) * (1 - Math.abs(x - L / 2) / L * 0.5))
  return { c, ox: L / 2, oy: A }
}

/** A corda do sino, cortada na altura dos olhos. */
function corda(): Quadro {
  const [c, g] = novaTela(11, 150)
  for (let y = 0; y < 146; y++) {
    const x = 5 + Math.sin(y * 0.03) * 1.6
    px(g, '#3a2a1c', x - 2, y, 5)
    px(g, (y >> 1) % 3 ? '#b08a52' : '#8a6a3c', x - 1, y, 3)
  }
  for (const x of [2, 4, 6, 8]) px(g, '#c9a468', x, 145, 1, 2 + (x % 3))
  return { c, ox: 5, oy: 176 } // termina no ar, acima do chão
}

/** As pegadas pequenas dos ladrões, saindo do círculo para a porta. */
function pegadas(): Quadro {
  const [c, g] = novaTela(70, 60)
  for (let i = 0; i < 22; i++) {
    const t = i / 22
    const x = 12 + t * 40 + (i % 2 ? 4 : -4) + sorte(i, 1, 12) * 8
    const y = 4 + t * 50
    px(g, 'rgba(20,18,16,.55)', x, y, 3, 2)
    px(g, 'rgba(20,18,16,.55)', x + (i % 2), y - 1, 1)
  }
  return { c, ox: 35, oy: 30 }
}

export function montarTorre(folha: Folha): Cena {
  const fixa = (q: Quadro, x: number, y: number, sombra = 0): Coisa => ({ x, y, quadros: [q], sombra })
  const coisas: Coisa[] = [
    fixa(parede(folha), 0, FUNDO),
    { ...fixa(pegadas(), 26, 34), y: FUNDO + 1 },
    fixa(corda(), 0, 6),
    fixa(folha.balde[1]!, 70, FUNDO + 18, 8),
    fixa(folha.lenha[0]!, -62, FUNDO + 16, 12),
    fixa(folha.sacos[0]!, 58, FUNDO + 32, 14),
    fixa(lanterna(), -30, 40),
    fixa(folha.capim[0]!, -84, FRENTE - 4),
    fixa(folha.samambaia[2]!, 84, FRENTE - 2),
  ]
  // As pegadas ficam no chão: desenhadas antes de todos, no lugar certo.
  coisas[1] = { x: 26, y: FUNDO + 1, quadros: [{ ...coisas[1]!.quadros[0]!, oy: -52 }] }
  return {
    chao,
    coisas,
    luzes: [
      { x: -30, y: 34, raio: 108, forca: 0.95 },
      { x: 52, y: FUNDO - 50, raio: 64, forca: 0.7, fria: true },
      { x: 34, y: -6, raio: 62, forca: 0.5, fria: true },
      { x: 0, y: 4, raio: 48, forca: 0.3, fria: true },
    ],
    ambiente: [44, 54, 66],
    nevoa: 0.4,
    dentro: true,
    foco: { x: 0, y: -22 },
    vagas: [
      { x: -48, y: 22, dir: 'lado' }, { x: 44, y: 28, dir: 'esq' }, { x: -18, y: 44, dir: 'cima' }, { x: 16, y: 46, dir: 'cima' },
      { x: -58, y: -6, dir: 'lado' }, { x: 62, y: 4, dir: 'esq' },
    ],
  }
}
