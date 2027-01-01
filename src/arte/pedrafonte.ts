import type { Cena, Coisa, Luz } from './cena'
import type { Folha, NomeDaVila } from './folhas'
import { HEROIS } from '../conteudo/herois'
import { criarHeroi } from './herois'
import { entre, limitar, mancha, novaTela, px, recolorir, sorte, vezes, type Cor, type Ctx, type Quadro } from './pixel'

// A praça de Pedrafonte à noite, em volta da fogueira (o ponto 0, 0).

const MATA: Cor[] = [[43, 76, 55], [52, 88, 59], [65, 103, 66]]
const FOLHAS: Cor[] = [[74, 74, 48], [90, 82, 54], [107, 91, 58]]
const TERRA: Cor = [142, 112, 78]
const PEDRA: Cor = [122, 120, 114]

/** Chão mais apagado e frio, para as pessoas e o fogo se destacarem. */
function apagar([r, g, b]: Cor): Cor {
  const m = r * 0.3 + g * 0.55 + b * 0.15
  return [(m + (r - m) * 0.74) * 0.84 - 3, (m + (g - m) * 0.74) * 0.84, (m + (b - m) * 0.74) * 0.84 + 4]
}

const TRILHAS = [[0, 0, 4, 240], [0, 0, -88, -18], [0, 0, 92, -30], [-88, -18, -168, -66]] as const

function ateATrilha(x: number, y: number) {
  let menor = Infinity
  for (const [x0, y0, x1, y1] of TRILHAS) {
    const a = x1 - x0
    const b = y1 - y0
    const t = limitar(((x - x0) * a + (y - y0) * b) / (a * a + b * b), 0, 1)
    menor = Math.min(menor, Math.hypot(x - x0 - a * t, (y - y0 - b * t) * 1.3))
  }
  return menor
}

function chao(x: number, y: number): Cor {
  const grao = sorte(x, y, 5)
  const n = mancha(x / 19, y / 19, 4) + (sorte(x >> 1, y >> 1, 3) - 0.5) * 0.16
  const borda = mancha(x / 26, y / 22, 71) * 34 + mancha(x / 7, y / 6, 72) * 12
  const praca = Math.hypot(x, (y + 4) * 1.2)
  const trilha = ateATrilha(x, y)
  const luz = 0.95 + grao * 0.1

  // calçada de pedra entre a fogueira e a torre
  if (Math.abs(x) < 17 + mancha(x / 9, y / 9, 8) * 9 && y < -18 && y > -60) {
    const fila = Math.floor((y + 600) / 7)
    const lx = (((x + fila * 5) % 11) + 11) % 11
    const junta = lx === 0 || (((y + 600) % 7) + 7) % 7 === 0
    const k = junta ? 0.55 : 0.86 + sorte(Math.floor((x + fila * 5) / 11), fila, 6) * 0.3
    return apagar(vezes(PEDRA, k * luz))
  }
  if (praca < 78 + borda || trilha < 9 + borda * 0.18) {
    // tufos de mato que voltam a crescer no barro
    if (mancha(x / 13, y / 12, 70) + (grao - 0.5) * 0.22 > 0.83 && praca > 34) return apagar(vezes([84, 110, 60], 0.9 + grao * 0.25))
    let k = luz * (n < 0.34 ? 0.87 : n > 0.64 ? 1.07 : 1)
    if (Math.hypot(x, y * 1.4) < 19 + n * 7) k *= 0.62 // chão queimado
    if (trilha < 6) k *= 1.08
    if (grao > 0.994) return apagar([206, 178, 120])
    if (grao < 0.004) k *= 0.6
    return apagar(vezes(TERRA, k))
  }
  const seco = mancha(x / 34, y / 34, 17) * 0.8 + mancha(x / 9, y / 9, 18) * 0.2 + (sorte(x, y, 6) - 0.5) * 0.16
  const tons = seco > 0.62 ? FOLHAS : MATA
  const t = n + (grao - 0.5) * 0.3
  return apagar(tons[t > 0.64 ? 2 : t > 0.36 ? 1 : 0]!)
}

/** Acende as janelas: o vidro escuro vira luz de vela, a moldura fica. */
function acender(casa: Quadro, janelas: readonly (readonly [number, number, number, number])[]): Quadro {
  const [c, g] = novaTela(casa.c.width, casa.c.height)
  g.drawImage(casa.c, 0, 0)
  for (const [x0, y0, x1, y1] of janelas) {
    const im = g.getImageData(x0, y0, x1 - x0, y1 - y0)
    const d = im.data
    for (let i = 0; i < d.length; i += 4) {
      if (d[i]! + d[i + 1]! + d[i + 2]! > 150) continue
      const linha = i / 4 / (x1 - x0) / (y1 - y0)
      d.set([255, entre(206, 150, linha), entre(104, 52, linha)], i)
    }
    g.putImageData(im, x0, y0)
  }
  return { ...casa, c }
}

/** A torre de onde o sino foi roubado, feita com a pedra e a telha do casarão. */
function torre(folha: Folha): Quadro {
  const fonte = folha.casarao[0]!.c
  const L = 62
  const A = 126
  const [c, g] = novaTela(L, A)
  const meio = L / 2
  const pedra = (x: number, y: number, l: number, a: number) => {
    for (let j = 0; j < a; j += 40) for (let i = 0; i < l; i += 28) g.drawImage(fonte, 7, 111, Math.min(28, l - i), Math.min(40, a - j), x + i, y + j, Math.min(28, l - i), Math.min(40, a - j))
  }
  pedra(9, 66, 44, 57) // corpo
  pedra(6, 36, 50, 30) // campanário
  px(g, '#4b4a48', 4, 64, 54, 3)
  px(g, '#8d8a80', 4, 63, 54)
  px(g, '#4b4a48', 4, 34, 54, 3)

  // arcos abertos: dá para ver a noite do outro lado, e nenhum sino
  for (const x of [11, 34]) {
    px(g, '#0b1519', x, 43, 17, 20)
    px(g, '#0b1519', x + 2, 41, 13, 2)
    px(g, '#0b1519', x + 5, 40, 7)
    px(g, '#8d8a80', x - 1, 43, 1, 20)
    px(g, '#8d8a80', x + 1, 40, 4)
    px(g, '#5c5a55', x + 17, 43, 1, 20)
    px(g, '#26353a', x, 61, 17, 2)
  }
  px(g, '#5a3c28', 11, 44, 17, 2) // a viga
  px(g, '#5a3c28', 34, 44, 17, 2)
  for (let y = 46; y < 57; y++) px(g, '#b08a52', 42 + Math.round(Math.sin(y * 0.5)), y) // a corda cortada
  px(g, '#d8b878', 41, 57, 1, 2)
  px(g, '#d8b878', 43, 57, 1, 1)

  // telhado em pirâmide, com a telha de verdade
  for (let i = 0; i < 31; i++) {
    const l = Math.round(entre(4, L - 2, (i / 30) ** 0.92))
    const x = Math.round(meio - l / 2)
    g.drawImage(fonte, 102 + (i % 2), 58 + (i % 42), Math.min(l, 46), 1, x, 4 + i, l, 1)
    px(g, '#2a1a18', x, 4 + i)
    px(g, '#2a1a18', x + l - 1, 4 + i)
  }
  px(g, '#3a211c', 1, 35, L - 2)
  px(g, '#d8b25a', meio - 1, 0, 2, 6)
  px(g, '#d8b25a', meio - 3, 2, 6)

  // porta e uma fresta
  px(g, '#191114', 24, 103, 14, 20)
  px(g, '#191114', 26, 101, 10, 2)
  px(g, '#8d8a80', 23, 103, 1, 20)
  px(g, '#8d8a80', 25, 100, 12)
  for (const x of [25, 29, 33]) px(g, '#4a3022', x, 104, 3, 19)
  px(g, '#8a8f92', 25, 109, 11)
  px(g, '#8a8f92', 25, 117, 11)
  px(g, '#12191c', 30, 78, 3, 11)
  px(g, '#8d8a80', 29, 77, 5)

  // luz da esquerda, sombra à direita e embaixo dos beirais
  const im = g.getImageData(0, 0, L, A)
  const d = im.data
  for (let y = 0; y < A; y++) {
    for (let x = 0; x < L; x++) {
      const i = (y * L + x) * 4
      if (!d[i + 3]) continue
      const lado = entre(1.18, 0.56, limitar((x - 6) / 50, 0, 1))
      const beiral = (y > 66 && y < 74) || (y > 36 && y < 40) ? 0.62 : 1
      const k = y > 34 ? lado * beiral : entre(1.12, 0.66, x / L)
      for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, d[i + j]! * k)
      const naBorda = y > 35 && (!d[i - 1] || !d[i + 7])
      if (naBorda) for (let j = 0; j < 3; j++) d[i + j] = d[i + j]! * 0.45
    }
  }
  g.putImageData(im, 0, 0)
  trepadeira(g, 9, 122, 46)
  trepadeira(g, 50, 122, 26)
  return { c, ox: meio, oy: A - 4 }
}

function trepadeira(g: Ctx, x: number, base: number, altura: number) {
  for (let i = 0; i < altura; i++) {
    const X = x + Math.sin(i * 0.23 + x) * 3
    px(g, '#2f4a2c', X, base - i)
    if (sorte(i, x, 3) > 0.35) px(g, sorte(i, x, 4) > 0.5 ? '#5f8a48' : '#41663a', X + (sorte(i, x, 5) - 0.5) * 7, base - i, 2)
  }
}

const COPAS: [NomeDaVila, number][] = [
  ['arvore', 0.56], ['jatoba', 0.66], ['samauma', 0.74], ['castanheira', 0.81], ['araucaria', 0.88], ['cajueiro', 0.94], ['ipe', 1],
]
const RASTEIRAS: NomeDaVila[] = ['moita', 'samambaia', 'moita', 'samambaia', 'capim', 'bromelia', 'tronco', 'rocha']

function mata(folha: Folha): Coisa[] {
  const saida: Coisa[] = []
  const sortear = (nome: NomeDaVila, s: number) => folha[nome][Math.floor(s * folha[nome].length)]!
  const livre = (x: number, y: number) => Math.hypot(x / 1.16, (y + 12) * 1.18) > 106 && Math.abs(x + 2) > (y > 0 ? 24 : 0)

  for (let y = -330; y < 420; y += 21) {
    for (let x = -420; x < 420; x += 25) {
      const X = Math.round(x + sorte(x, y, 21) * 22)
      const Y = Math.round(y + sorte(x, y, 22) * 18)
      const s = sorte(x, y, 23)
      if (!livre(X, Y)) continue
      // Atrás da torre, só árvore de tronco escuro: um tronco claro parece um defeito na pedra.
      const atrasDaTorre = Math.abs(X) < 70 && Y > -160 && Y < -50
      const nome = atrasDaTorre ? 'arvore' : COPAS.find(([, ate]) => s < ate)![0]
      const q = sortear(nome, sorte(x, y, 24))
      // Nada de copa na frente da praça: só planta baixa.
      const tampa = Y > 0 && Math.abs(X) < 130 && Y - q.oy < 62
      const nasCasas = Y < 10 && Y > -150 && Math.abs(X) < 200 && Y > -70
      if (!tampa && !nasCasas && sorte(x, y, 25) > 0.12) saida.push({ x: X, y: Y, quadros: [q], sombra: 13 })
      else saida.push({ x: X, y: Y, quadros: [sortear(RASTEIRAS[Math.floor(s * RASTEIRAS.length)]!, sorte(x, y, 26))], sombra: 9 })
    }
  }
  // moldura baixa em volta da praça
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2
    const r = 100 + sorte(i, 1, 31) * 20
    const x = Math.round(Math.cos(a) * r * 1.16)
    const y = Math.round(Math.sin(a) * r * 0.84 - 8)
    if (Math.abs(x) < 26 || (y < -20 && Math.abs(x) < 150)) continue
    saida.push({ x, y, quadros: [sortear(RASTEIRAS[i % 6]!, sorte(i, 2, 31))], sombra: 8 })
  }
  return saida
}

export function montarPedrafonte(folha: Folha): Cena {
  const casa = (nome: 'cabana' | 'casa' | 'casarao', janelas: [number, number, number, number][]) => acender(folha[nome][0]!, janelas)
  const fixa = (nome: NomeDaVila, x: number, y: number, i = 0, sombra = 0): Coisa => ({ x, y, quadros: [folha[nome][i]!], sombra })
  const tocha = (x: number, y: number): Coisa => ({ x, y, quadros: folha.tocha, qps: 8 })
  const heroi = (id: string, dir: 'baixo' | 'cima' | 'lado' | 'esq', x: number, y: number): Coisa => {
    const { classe, visual } = HEROIS.find((h) => h.id === id)!.personagem
    return { x, y, quadros: [criarHeroi(folha, classe, visual)[dir][0]!], sombra: 8 }
  }
  // A pedra da torre pega menos cor que o resto, para não competir com o fogo.
  const fria = recolorir(torre(folha), (r, g, b) => [r * 0.96, g, b * 1.04])

  const coisas: Coisa[] = [
    ...mata(folha),
    { x: 4, y: -54, quadros: [fria] },
    { x: -96, y: -20, quadros: [casa('cabana', [[16, 83, 29, 95], [61, 83, 74, 95]])] },
    { x: 106, y: -32, quadros: [casa('casa', [[22, 107, 34, 122], [88, 107, 99, 122]])] },
    { x: -206, y: -62, quadros: [casa('casarao', [[37, 121, 48, 136], [106, 121, 117, 136]])] },
    { x: 0, y: 4, quadros: folha.fogo, qps: 9 },
    fixa('banco', -2, 36), // um lugar vago, de frente para quem joga
    fixa('lenha', 46, -24, 0, 12),
    fixa('balde', -50, -14, 0, 8),
    fixa('balde', 62, -24, 1, 8),
    fixa('palicada', -62, 78),
    fixa('palicada', -98, 74, 1),
    fixa('palicada', 62, 78, 2),
    fixa('palicada', 98, 74),
    tocha(-36, 80),
    tocha(36, 80),
    tocha(-30, -46),
    tocha(40, -46),
    heroi('bento', 'lado', -27, 3),
    heroi('iris', 'esq', 27, 4),
    heroi('celeste', 'baixo', -14, -15),
    heroi('cael', 'baixo', 15, -14),
  ]
  const luzes: Luz[] = [
    { x: 0, y: -6, raio: 128, forca: 1 },
    { x: 0, y: -4, raio: 54, forca: 0.5 },
    ...[[-36, 40], [36, 40], [-30, -86], [40, -86]].map(([x, y]) => ({ x: x!, y: y!, raio: 62, forca: 0.8 })),
    ...[[-118, -36], [-73, -36], [73, -56], [138, -56], [-240, -90], [-172, -90]].map(([x, y]) => ({ x: x!, y: y!, raio: 34, forca: 0.75 })),
    { x: 10, y: -170, raio: 120, forca: 0.34, fria: true }, // lua na torre
    { x: -150, y: 40, raio: 120, forca: 0.16, fria: true },
    { x: 170, y: 90, raio: 130, forca: 0.16, fria: true },
  ]
  return { chao, coisas, luzes, ambiente: [52, 64, 86] }
}
