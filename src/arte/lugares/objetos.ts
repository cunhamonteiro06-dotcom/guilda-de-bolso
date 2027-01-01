import type { Folha } from '../folhas'
import { novaTela, px, sorte, type Ctx, type Quadro } from '../pixel'

// Objetos que não existem na folha, montados com as texturas dela e poucos pontos de cor.

/** Preenche um retângulo com a pedra do casarão. */
export function pedraDoCasarao(g: Ctx, folha: Folha, x: number, y: number, l: number, a: number) {
  const fonte = folha.casarao[0]!.c
  for (let j = 0; j < a; j += 40) {
    for (let i = 0; i < l; i += 28) {
      const L = Math.min(28, l - i)
      const A = Math.min(40, a - j)
      g.drawImage(fonte, 7, 111, L, A, x + i, y + j, L, A)
    }
  }
}

/** Multiplica a cor de tudo que já foi desenhado, ponto a ponto. */
export function sombrear(g: Ctx, luz: (x: number, y: number) => number) {
  const { width: l, height: a } = g.canvas
  const im = g.getImageData(0, 0, l, a)
  for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) {
    const i = (y * l + x) * 4
    if (!im.data[i + 3]) continue
    const k = luz(x, y)
    for (let j = 0; j < 3; j++) im.data[i + j] = Math.min(255, im.data[i + j]! * k)
  }
  g.putImageData(im, 0, 0)
}

const TOM = ['#8f9490', '#7d837f', '#a09f93']
const ESCURO = '#23292a'

/** Lápide, com musgo. O tipo muda a forma e a semente muda a inclinação e as rachaduras. */
export function lapide(tipo: 0 | 1 | 2, semente: number): Quadro {
  const [c, g] = novaTela(22, 30)
  const torta = (sorte(semente, 1, 40) - 0.5) * 7
  const cor = TOM[Math.floor(sorte(semente, 2, 40) * 3)]!
  const bloco = (x: number, y: number, l: number, a: number) => {
    for (let j = 0; j < a; j++) {
      const X = Math.round(11 + x + ((26 - y - j) / 26) * torta)
      px(g, ESCURO, X - 1, y + j, l + 2)
      px(g, cor, X, y + j, l)
      px(g, '#b9bbb0', X, y + j, 2)
      px(g, '#5b6160', X + l - 2, y + j, 2)
    }
  }
  if (tipo === 2) {
    bloco(-2, 4, 4, 23) // cruz
    bloco(-7, 10, 14, 4)
  } else {
    if (tipo === 0) { bloco(-4, 7, 8, 1); bloco(-5, 8, 10, 1) }
    bloco(-6, tipo === 0 ? 9 : 11, 12, tipo === 0 ? 18 : 16)
    for (let i = 0; i < 3; i++) px(g, '#565c5b', 7 + torta * 0.4, 14 + i * 3, 7 - i) // letras gastas
  }
  for (let i = 0; i < 16; i++) px(g, i % 2 ? '#4f6b3c' : '#3d5632', 4 + sorte(semente, i, 41) * 14, 23 + sorte(semente, i, 42) * 4, 2)
  px(g, 'rgba(8,12,12,.5)', 3, 27, 17, 2)
  return { c, ox: 11, oy: 27 }
}

/** Cova aberta, com o monte de terra ao lado. */
export function cova(): Quadro {
  const [c, g] = novaTela(64, 34)
  for (let y = 0; y < 26; y++) {
    const l = Math.round(19 * Math.sqrt(1 - ((y - 13) / 13.5) ** 2))
    px(g, '#3a2a1e', 22 - l - 1, 5 + y, l * 2 + 2)
    px(g, y < 5 ? '#241a14' : '#0b0908', 22 - l, 5 + y, l * 2)
  }
  for (let i = 0; i < 260; i++) {
    const a = sorte(i, 1, 51) * Math.PI
    const r = Math.sqrt(sorte(i, 2, 51))
    px(g, ['#5e4631', '#7a5b3f', '#4a3626', '#8c6a49'][i % 4]!, 49 + Math.cos(a) * r * 13, 28 - Math.sin(a) * r * 15, 2)
  }
  return { c, ox: 32, oy: 20 }
}

/** A mão que sai da terra. */
export function mao(): Quadro {
  const [c, g] = novaTela(9, 15)
  for (const [x, y, a] of [[1, 3, 4], [3, 1, 6], [5, 0, 7], [7, 3, 4]] as const) { px(g, '#1c241f', x - 1, y, 3, a + 1); px(g, '#8fa08a', x, y, 1, a) }
  px(g, '#1c241f', 0, 6, 9, 9)
  px(g, '#8fa08a', 1, 6, 7, 4)
  px(g, '#6f806c', 2, 10, 5, 5)
  px(g, '#4b5a4a', 5, 7, 2, 7)
  return { c, ox: 4, oy: 13 }
}

/** Lanterna no chão ou pendurada, acesa. */
export function lanterna(): Quadro {
  const [c, g] = novaTela(9, 15)
  px(g, '#3a3330', 3, 0, 3, 2)
  px(g, '#1d1a1a', 1, 2, 7, 2)
  px(g, '#ffd27a', 2, 4, 5, 7)
  px(g, '#fff2c4', 3, 6, 3, 4)
  for (const x of [1, 4, 7]) px(g, '#1d1a1a', x, 4, 1, 7)
  px(g, '#1d1a1a', 1, 11, 7, 3)
  return { c, ox: 4, oy: 13 }
}

/** Muro baixo de pedra, visto de frente. */
export function muro(folha: Folha, largura: number): Quadro {
  const [c, g] = novaTela(largura, 22)
  pedraDoCasarao(g, folha, 0, 3, largura, 19)
  for (let x = 0; x < largura; x++) {
    px(g, '#a7a79b', x, 2 + Math.round(Math.sin(x * 0.19) * 1.2))
    if (sorte(x, 7, 61) > 0.6) px(g, sorte(x, 8, 61) > 0.5 ? '#5f7f45' : '#48663a', x, 3, 1, 1 + sorte(x, 9, 61) * 7)
  }
  sombrear(g, (_x, y) => 1 - y * 0.028)
  return { c, ox: largura / 2, oy: 21 }
}
