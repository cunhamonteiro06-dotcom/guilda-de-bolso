import type { Direcao } from './herois'
import { limitar, luzSuave, novaTela, px, rgb, sorte, type Cor, type Ctx, type Quadro } from './pixel'

export interface Coisa {
  x: number
  /** Linha do chão. Quem está mais embaixo é desenhado por cima. */
  y: number
  quadros: Quadro[]
  /** Quadros por segundo. Sem isso, fica parado. */
  qps?: number
  sombra?: number
}

export interface Luz {
  x: number
  y: number
  raio: number
  forca: number
  fria?: boolean
}

export interface Cena {
  chao(x: number, y: number): Cor
  coisas: Coisa[]
  luzes: Luz[]
  ambiente: Cor
  /** Para onde a câmera olha. */
  foco: { x: number; y: number }
  /** Onde os heróis do grupo ficam, na ordem. */
  vagas: { x: number; y: number; dir: Direcao }[]
  /** Força da névoa: 1 é o normal. */
  nevoa?: number
  /** Dentro de construções não há vaga-lumes. */
  dentro?: boolean
}

export interface Camera {
  x: number
  y: number
  largura: number
  altura: number
}

function texturaDaNevoa(): HTMLCanvasElement {
  const N = 256
  const [c, g] = novaTela(N, N)
  const im = g.createImageData(N, N)
  const nuvens = Array.from({ length: 26 }, (_, i) => [sorte(i, 1, 4) * N, sorte(i, 2, 4) * N, 26 + sorte(i, 3, 4) * 46, 9 + sorte(i, 4, 4) * 15] as const)
  for (let y = 0; y < N; y += 2) {
    for (let x = 0; x < N; x += 2) {
      let s = 0
      for (const [bx, by, rx, ry] of nuvens) {
        const dx = Math.abs(x - bx)
        const dy = Math.abs(y - by)
        s += Math.max(0, 1 - (Math.min(dx, N - dx) / rx) ** 2 - (Math.min(dy, N - dy) / ry) ** 2)
      }
      const a = Math.min(3, Math.floor((s + sorte(x, y, 2) * 0.22) * 2.6)) * 26
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) im.data.set([176, 190, 192, a], ((y + j) * N + x + i) * 4)
    }
  }
  g.putImageData(im, 0, 0)
  return c
}

function sombra(g: Ctx, x: number, y: number, raio: number) {
  g.fillStyle = 'rgba(10,16,18,.34)'
  const h = Math.max(1, Math.round(raio * 0.32))
  for (let j = -h; j <= h; j++) {
    const l = Math.round(raio * Math.sqrt(1 - (j * j) / (h * h + 0.5)))
    g.fillRect(Math.round(x) - l, Math.round(y) + j, l * 2, 1)
  }
}

/** Peça que se mexe entre um quadro e outro. */
export interface Movel extends Omit<Coisa, 'quadros' | 'qps'> {
  quadro: Quadro
  /** Caído no chão. */
  deitado?: boolean
  alfa?: number
}

export interface Extras {
  moveis?: Movel[]
  /** Desenha por cima do chão e por baixo de todo mundo, nas coordenadas da cena. */
  noChao?: (g: Ctx) => void
}

/** Prepara a cena para uma câmera fixa e devolve a função que pinta cada instante. */
export function prepararCena(cena: Cena, cam: Camera): (g: Ctx, tempo: number, extras?: Extras) => void {
  const { largura: L, altura: A } = cam
  const ox = Math.round(cam.x - L / 2)
  const oy = Math.round(cam.y - A / 2)

  const [chao, cg] = novaTela(L, A)
  const im = cg.createImageData(L, A)
  for (let y = 0, i = 0; y < A; y++) for (let x = 0; x < L; x++, i += 4) im.data.set([...cena.chao(x + ox, y + oy), 255], i)
  cg.putImageData(im, 0, 0)

  const visiveis = cena.coisas
    .filter(({ x, y, quadros: [q] }) => q && x - q.ox < ox + L && x - q.ox + q.c.width > ox && y - q.oy < oy + A && y - q.oy + q.c.height > oy)
    .sort((a, b) => a.y - b.y)
  const [luz, lg] = novaTela(L, A)
  const nevoa = texturaDaNevoa()

  const pintarMovel = (g: Ctx, { quadro: q, x, y, deitado, alfa = 1 }: Movel) => {
    g.globalAlpha = alfa
    if (deitado) {
      g.save()
      g.translate(Math.round(x - ox), Math.round(y - oy) - 5)
      g.rotate(Math.PI / 2)
      g.drawImage(q.c, -Math.round(q.oy * 0.62), -q.ox)
      g.restore()
    } else g.drawImage(q.c, Math.round(x - q.ox - ox), Math.round(y - q.oy - oy))
    g.globalAlpha = 1
  }

  return (g, tempo, { moveis = [], noChao } = {}) => {
    g.drawImage(chao, 0, 0)
    if (noChao) {
      g.save()
      g.translate(-ox, -oy)
      noChao(g)
      g.restore()
    }
    for (const c of visiveis) if (c.sombra) sombra(g, c.x - ox, c.y - oy, c.sombra)
    for (const m of moveis) if (m.sombra && !m.deitado) sombra(g, m.x - ox, m.y - oy, m.sombra)
    // As duas listas já vêm em ordem de profundidade: intercala.
    const fila = [...moveis].sort((a, b) => a.y - b.y)
    for (const c of visiveis) {
      while (fila[0] && fila[0].y < c.y) pintarMovel(g, fila.shift()!)
      const q = c.quadros[c.qps ? Math.floor(tempo * c.qps) % c.quadros.length : 0]!
      g.drawImage(q.c, Math.round(c.x - q.ox - ox), Math.round(c.y - q.oy - oy))
    }
    for (const m of fila) pintarMovel(g, m)

    for (const [vel, forca, k] of [[7, 0.5, 1], [-4, 0.3, 1.35]] as const) {
      g.globalAlpha = Math.min(1, forca * (cena.nevoa ?? 1))
      const x0 = -((((ox * k + tempo * vel) % 256) + 256) % 256)
      const y0 = -((((oy * k) % 256) + 256) % 256)
      for (let y = y0; y < A; y += 256) for (let x = x0; x < L; x += 256) g.drawImage(nevoa, Math.round(x), Math.round(y))
    }
    g.globalAlpha = 1

    lg.globalCompositeOperation = 'source-over'
    lg.fillStyle = rgb(cena.ambiente)
    lg.fillRect(0, 0, L, A)
    lg.globalCompositeOperation = 'lighter'
    for (const l of cena.luzes) {
      const tremor = l.fria ? 0 : Math.sin(tempo * 11 + l.x) * 2
      luzSuave(lg, l.x - ox, l.y - oy, Math.max(2, l.raio + tremor), l.forca, l.fria ? [190, 206, 220] : [255, 172, 100], l.fria ? undefined : [255, 150, 68])
    }
    g.globalCompositeOperation = 'multiply'
    g.drawImage(luz, 0, 0)
    g.globalCompositeOperation = 'source-over'

    // vaga-lumes
    for (let i = 0; i < (cena.dentro ? 0 : 18); i++) {
      const brilho = Math.sin(tempo * 1.7 + i * 2.3)
      if (brilho < 0.2) continue
      const x = sorte(i, 1, 9) * L + Math.sin(tempo * 0.6 + i) * 9
      const y = sorte(i, 2, 9) * A + Math.cos(tempo * 0.5 + i * 2) * 7
      px(g, `rgba(214,240,140,${limitar(brilho, 0, 0.9).toFixed(2)})`, x, y)
    }
  }
}
