import type { Coisa } from '../cena'
import type { Folha, NomeDaVila } from '../folhas'
import { limitar, mancha, px, sorte, type Cor, type Ctx } from '../pixel'

// O que os lugares têm em comum: terra, folhas, mata e trepadeiras.

export const MATA: Cor[] = [[43, 76, 55], [52, 88, 59], [65, 103, 66]]
export const FOLHAS: Cor[] = [[74, 74, 48], [90, 82, 54], [107, 91, 58]]
export const TERRA: Cor = [142, 112, 78]
export const PEDRA: Cor = [122, 120, 114]

/** Chão mais apagado e frio, para as pessoas e o fogo se destacarem. */
export function apagar([r, g, b]: Cor): Cor {
  const m = r * 0.3 + g * 0.55 + b * 0.15
  return [(m + (r - m) * 0.74) * 0.84 - 3, (m + (g - m) * 0.74) * 0.84, (m + (b - m) * 0.74) * 0.84 + 4]
}

/** Distância até a linha entre dois pontos. */
export function ateALinha(x: number, y: number, [x0, y0, x1, y1]: readonly [number, number, number, number]) {
  const a = x1 - x0
  const b = y1 - y0
  const t = limitar(((x - x0) * a + (y - y0) * b) / (a * a + b * b), 0, 1)
  return Math.hypot(x - x0 - a * t, (y - y0 - b * t) * 1.3)
}

/** Chão da mata: folhas secas e musgo em manchas. */
export function chaoDaMata(x: number, y: number): Cor {
  const grao = sorte(x, y, 5)
  const n = mancha(x / 19, y / 19, 4) + (sorte(x >> 1, y >> 1, 3) - 0.5) * 0.16
  const seco = mancha(x / 34, y / 34, 17) * 0.8 + mancha(x / 9, y / 9, 18) * 0.2 + (sorte(x, y, 6) - 0.5) * 0.16
  const t = n + (grao - 0.5) * 0.3
  return apagar((seco > 0.62 ? FOLHAS : MATA)[t > 0.64 ? 2 : t > 0.36 ? 1 : 0]!)
}

export function trepadeira(g: Ctx, x: number, base: number, altura: number) {
  for (let i = 0; i < altura; i++) {
    const X = x + Math.sin(i * 0.23 + x) * 3
    px(g, '#2f4a2c', X, base - i)
    if (sorte(i, x, 3) > 0.35) px(g, sorte(i, x, 4) > 0.5 ? '#5f8a48' : '#41663a', X + (sorte(i, x, 5) - 0.5) * 7, base - i, 2)
  }
}

const COPAS: [NomeDaVila, number][] = [
  ['arvore', 0.56], ['jatoba', 0.66], ['samauma', 0.74], ['castanheira', 0.81], ['araucaria', 0.88], ['cajueiro', 0.94], ['ipe', 1],
]
export const RASTEIRAS: NomeDaVila[] = ['moita', 'samambaia', 'moita', 'samambaia', 'capim', 'bromelia', 'tronco', 'rocha']
export const sortear = (folha: Folha, nome: NomeDaVila, s: number) => folha[nome][Math.floor(s * folha[nome].length)]!

/**
 * Espalha a mata por todo o quadro. `onde` diz o que cabe em cada ponto: nada, só planta baixa,
 * árvore de tronco escuro ou qualquer árvore.
 */
export function semearMata(folha: Folha, onde: (x: number, y: number, alturaDaCopa: number) => 'nada' | 'baixa' | 'escura' | 'copa', semente = 21): Coisa[] {
  const saida: Coisa[] = []
  for (let y = -330; y < 420; y += 21) {
    for (let x = -420; x < 420; x += 25) {
      const X = Math.round(x + sorte(x, y, semente) * 22)
      const Y = Math.round(y + sorte(x, y, semente + 1) * 18)
      const s = sorte(x, y, semente + 2)
      const copa = sortear(folha, COPAS.find(([, ate]) => s < ate)![0], sorte(x, y, semente + 3))
      const cabe = onde(X, Y, copa.oy)
      if (cabe === 'nada') continue
      if (cabe !== 'baixa' && sorte(x, y, semente + 4) > 0.12) {
        const q = cabe === 'escura' ? sortear(folha, 'arvore', sorte(x, y, semente + 3)) : copa
        saida.push({ x: X, y: Y, quadros: [q], sombra: 13 })
      } else saida.push({ x: X, y: Y, quadros: [sortear(folha, RASTEIRAS[Math.floor(s * RASTEIRAS.length)]!, sorte(x, y, semente + 5))], sombra: 9 })
    }
  }
  return saida
}
