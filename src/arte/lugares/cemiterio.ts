import type { Cena, Coisa, Luz } from '../cena'
import type { Folha } from '../folhas'
import { mancha, sorte, vezes, type Cor } from '../pixel'
import { apagar, ateALinha, chaoDaMata, RASTEIRAS, semearMata, sortear, TERRA } from './comum'
import { cova, lanterna, lapide, mao, muro } from './objetos'

const CAPIM: Cor[] = [[58, 78, 56], [70, 92, 62], [84, 106, 68]]

function chao(x: number, y: number): Cor {
  const grao = sorte(x, y, 5)
  const n = mancha(x / 17, y / 15, 14) + (sorte(x >> 1, y >> 1, 3) - 0.5) * 0.16
  if (Math.hypot(x / 1.45, (y + 8) * 1.15) > 96 + mancha(x / 20, y / 20, 71) * 22) return chaoDaMata(x, y)
  const caminho = ateALinha(x, y, [0, 130, 6, -46])
  if (caminho < 8 + mancha(x / 8, y / 8, 72) * 9) return apagar(vezes(TERRA, (0.82 + grao * 0.12) * (n < 0.34 ? 0.86 : 1)))
  return apagar(CAPIM[n + (grao - 0.5) * 0.4 > 0.62 ? 2 : n > 0.38 ? 1 : 0]!)
}

export function montarCemiterio(folha: Folha): Cena {
  const coisas: Coisa[] = semearMata(folha, (x, y, altura) => {
    if (Math.hypot(x / 1.5, (y + 8) * 1.15) < 104 || (Math.abs(x) < 20 && y > 0)) return 'nada'
    return y > 0 && Math.abs(x) < 150 && y - altura < 74 ? 'baixa' : 'escura'
  }, 51)

  // fileiras de lápides: as do fundo são mais velhas e mais tortas
  for (let fila = 0; fila < 4; fila++) {
    for (let i = -4; i <= 4; i++) {
      const s = fila * 20 + i + 50
      const x = i * 27 + (fila % 2) * 12 + Math.round((sorte(s, 1, 70) - 0.5) * 7)
      const y = -72 + fila * 30 + Math.round((sorte(s, 2, 70) - 0.5) * 6)
      if (Math.abs(x - 3) < 17 || sorte(s, 3, 70) < 0.14 || (x > 20 && x < 86 && y < -30) || Math.hypot(x, y - 24) < 34) continue
      coisas.push({ x, y, quadros: [lapide(Math.floor(sorte(s, 4, 70) * 3) as 0 | 1 | 2, s)], sombra: 8 })
      if (sorte(s, 5, 70) > 0.55) coisas.push({ x: x + 9, y: y + 3, quadros: [sortear(folha, 'capim', sorte(s, 6, 70))] })
    }
  }
  const abertas: [number, number][] = [[50, -46], [-58, -80]]
  for (const [x, y] of abertas) coisas.push({ x, y, quadros: [cova()] })
  coisas.push(
    { x: 41, y: -43, quadros: [mao()] },
    { x: 57, y: -66, quadros: [lapide(1, 7)], sombra: 8 },
    { x: -86, y: 58, quadros: [muro(folha, 130)] },
    { x: 86, y: 58, quadros: [muro(folha, 130)] },
    { x: -26, y: 52, quadros: [lanterna()] },
  )
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2
    coisas.push({ x: Math.round(Math.cos(a) * 148), y: Math.round(Math.sin(a) * 84 - 10), quadros: [sortear(folha, RASTEIRAS[i % 5]!, sorte(i, 2, 33))], sombra: 8 })
  }

  const luzes: Luz[] = [
    { x: -26, y: 46, raio: 92, forca: 0.95 },
    { x: 20, y: -70, raio: 150, forca: 0.5, fria: true }, // a lua
    { x: 50, y: -46, raio: 54, forca: 0.45, fria: true },
    { x: -70, y: -50, raio: 90, forca: 0.3, fria: true },
  ]
  return {
    chao, coisas, luzes, ambiente: [50, 66, 84], nevoa: 1.7, foco: { x: 4, y: -12 },
    vagas: [
      { x: -8, y: 30, dir: 'cima' }, { x: 12, y: 34, dir: 'cima' }, { x: -24, y: 36, dir: 'lado' }, { x: 29, y: 29, dir: 'esq' },
      { x: 2, y: 50, dir: 'cima' }, { x: 24, y: 50, dir: 'cima' },
    ],
  }
}
