// Base de todo o desenho: telas pequenas, sorteio que se repete e luz em degradê.
// A técnica vem do jogo Pindorama.

export type Ctx = CanvasRenderingContext2D
export type Cor = readonly [number, number, number]

/** Um desenho pronto e o ponto dele que encosta no chão. */
export interface Quadro {
  c: HTMLCanvasElement
  ox: number
  oy: number
}

export function novaTela(largura: number, altura: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas')
  c.width = largura
  c.height = altura
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingEnabled = false
  return [c, g]
}

export const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
export const entre = (a: number, b: number, t: number) => a + (b - a) * t
export const rgb = (c: Cor) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
export const vezes = (c: Cor, k: number): Cor => [c[0] * k, c[1] * k, c[2] * k]

export function px(g: Ctx, cor: string, x: number, y: number, l = 1, a = 1) {
  g.fillStyle = cor
  g.fillRect(Math.round(x), Math.round(y), l, a)
}

/** Número entre 0 e 1 que depende só do ponto e da semente. */
export function sorte(x: number, y: number, semente: number) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(semente, 1274126177)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Ruído suave, para manchas de chão e de mata. */
export function mancha(x: number, y: number, semente: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const suave = (t: number) => t * t * (3 - 2 * t)
  const fx = suave(x - xi)
  const fy = suave(y - yi)
  const cima = entre(sorte(xi, yi, semente), sorte(xi + 1, yi, semente), fx)
  const baixo = entre(sorte(xi, yi + 1, semente), sorte(xi + 1, yi + 1, semente), fx)
  return entre(cima, baixo, fy)
}

export function recolorir(q: Quadro, f: (r: number, g: number, b: number) => Cor): Quadro {
  const [c, g] = novaTela(q.c.width, q.c.height)
  g.drawImage(q.c, 0, 0)
  const im = g.getImageData(0, 0, c.width, c.height)
  const d = im.data
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const [r, v, b] = f(d[i]!, d[i + 1]!, d[i + 2]!)
    d[i] = r
    d[i + 1] = v
    d[i + 2] = b
  }
  g.putImageData(im, 0, 0)
  return { c, ox: q.ox, oy: q.oy }
}

export function espelhar(q: Quadro): Quadro {
  const [c, g] = novaTela(q.c.width, q.c.height)
  g.translate(c.width, 0)
  g.scale(-1, 1)
  g.drawImage(q.c, 0, 0)
  return { c, ox: q.c.width - 1 - q.ox, oy: q.oy }
}

// Queda da luz em muitos degraus, para o degradê não formar anéis.
const QUEDA: [number, number][] = [
  [0, 1], [0.07, 0.97], [0.17, 0.82], [0.28, 0.66], [0.39, 0.52], [0.5, 0.39],
  [0.61, 0.28], [0.72, 0.185], [0.83, 0.1], [0.94, 0.03], [1, 0],
]

export function luzSuave(g: Ctx, x: number, y: number, raio: number, forca: number, centro: Cor, borda: Cor = centro) {
  const d = g.createRadialGradient(x, y, 0, x, y, raio)
  for (const [p, k] of QUEDA) {
    const c = centro.map((v, i) => Math.round(entre(v, borda[i]!, p)))
    d.addColorStop(p, `rgba(${c},${(k * Math.min(1, forca)).toFixed(3)})`)
  }
  g.fillStyle = d
  g.fillRect(x - raio, y - raio, raio * 2, raio * 2)
}
