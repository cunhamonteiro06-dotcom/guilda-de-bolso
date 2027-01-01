import type { Cena, Coisa } from '../cena'
import type { Folha } from '../folhas'
import { mancha, sorte, vezes, type Cor } from '../pixel'
import { apagar, chaoDaMata, RASTEIRAS, semearMata, sortear, TERRA } from './comum'
import { lanterna } from './objetos'

/** O meio da trilha em cada altura: ela serpenteia e some no fundo. */
const meio = (y: number) => Math.sin(y / 46) * 24 + Math.sin(y / 17) * 4

function chao(x: number, y: number): Cor {
  const grao = sorte(x, y, 5)
  const d = Math.abs(x - meio(y))
  const borda = mancha(x / 9, y / 9, 72) * 12
  if (d > 15 + borda) return chaoDaMata(x, y)
  const n = mancha(x / 12, y / 15, 24)
  // o sulco do sino arrastado, com água parada
  if (d < 5 + n * 3) return apagar(grao > 0.97 ? [150, 168, 170] : vezes([88, 76, 66], 0.72 + grao * 0.16))
  if (d < 8 + n * 3) return apagar(vezes(TERRA, 1.02 + grao * 0.1))
  return apagar(vezes(TERRA, (0.74 + grao * 0.12) * (n < 0.35 ? 0.85 : 1)))
}

export function montarTrilha(folha: Folha): Cena {
  const coisas: Coisa[] = semearMata(folha, (x, y, altura) => {
    const d = Math.abs(x - meio(y))
    if (d < (y > -14 ? 48 : 30)) return 'nada'
    // Na frente do grupo só planta baixa; dos lados e no fundo a mata fecha.
    return y > 8 && d < 120 && y - altura < 44 ? 'baixa' : d < 52 ? 'escura' : 'copa'
  }, 81)
  for (let y = -130; y < 130; y += 13) {
    for (const lado of [-1, 1]) {
      const s = y * 3 + lado
      if (sorte(s, 1, 90) < 0.3) continue
      coisas.push({ x: Math.round(meio(y) + lado * (26 + sorte(s, 2, 90) * 9)), y, quadros: [sortear(folha, RASTEIRAS[Math.floor(sorte(s, 3, 90) * 6)]!, sorte(s, 4, 90))], sombra: 7 })
    }
  }
  const cogumelos: [number, number][] = [[-46, -14], [50, -40], [-38, 44]]
  for (const [x, y] of cogumelos) coisas.push({ x, y, quadros: [folha.cogumelo[0]!] })
  coisas.push(
    { x: -36, y: -46, quadros: [folha.tronco[0]!], sombra: 12 },
    { x: 22, y: 27, quadros: [lanterna()] },
  )
  return {
    chao,
    coisas,
    luzes: [
      { x: 20, y: 16, raio: 104, forca: 1 },
      { x: meio(-100), y: -100, raio: 100, forca: 0.4, fria: true },
      ...cogumelos.map(([x, y]) => ({ x, y: y - 8, raio: 26, forca: 0.5, fria: true })),
    ],
    ambiente: [44, 58, 72],
    nevoa: 1.3,
    foco: { x: 2, y: -18 },
    vagas: [
      { x: 2, y: 6, dir: 'cima' }, { x: 18, y: 12, dir: 'cima' }, { x: -10, y: 20, dir: 'cima' }, { x: 8, y: 30, dir: 'cima' },
      { x: -12, y: 40, dir: 'cima' }, { x: 12, y: 48, dir: 'cima' },
    ],
  }
}
