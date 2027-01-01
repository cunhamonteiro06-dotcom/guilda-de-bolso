import type { Folha } from './folhas'
import { vestir, type Pincel, type Passos, type Traje } from './herois'
import { entre, espelhar, novaTela, px, recolorir, vezes, type Cor, type Quadro } from './pixel'

// Monstros. Os de duas pernas vestem o mesmo boneco dos heróis, com outra pele e outra cabeça.
// Lobo e rato vêm dos bichos da folha, com outra cor. A aranha é desenhada aqui.

const PRETO: Cor = [18, 15, 18]
const OSSO: Cor = [216, 208, 184]
const nada = { cabeca: 'nenhuma', arma: 'nenhuma', tunica: false, detalhe: [70, 62, 52], manto: [60, 54, 50], cabelo: [40, 34, 32] } as const

interface Receita {
  pele: Cor
  traje: Traje
  extra: (p: Pincel) => void
  /** Linhas do corpo a tirar, para ficar mais baixo. */
  baixinho?: number[]
  /** Aumenta o boneco pronto. */
  grande?: number
}

/** Cabeça redonda e sem cabelo, com olhos. */
function cranio({ por, faixa, m, dir }: Pincel, pele: Cor, olho: Cor | null, queixo = 12) {
  faixa(2, m - 3, m + 3, pele, 1.2, 0.85)
  faixa(3, m - 4, m + 4, pele, 1.2, 0.8)
  for (let y = 4; y <= queixo; y++) {
    const l = y > queixo - 2 ? 3 : 5
    faixa(y, m - l, m + l, pele, 1.15 - (y - 4) * 0.03, 0.62)
  }
  if (!olho || dir === 'cima') return
  for (const x of dir === 'baixo' ? [-3, 2] : [2]) {
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) por(m + x + i, 7 + j, PRETO)
    por(m + x + (dir === 'baixo' && x < 0 ? 1 : 0), 7, olho, 1.2)
  }
}

const orelhas = ({ por, m, dir }: Pincel, pele: Cor) => {
  for (const s of dir === 'lado' ? [-1] : [-1, 1]) {
    for (let i = 0; i < 5; i++) { por(m + s * (5 + i), 7 - Math.floor(i / 2), pele, s < 0 ? 1.1 : 0.75); if (i < 3) por(m + s * (5 + i), 8 - Math.floor(i / 2), pele, 0.6) }
  }
}

const lamina = ({ por, dir }: Pincel, cor: Cor, brilho: Cor = cor) => {
  const x = dir === 'baixo' ? 0 : dir === 'lado' ? 15 : 18
  for (let i = 0; i < 10; i++) { por(x - Math.round(Math.sin(i / 3.2) * 1.6), 17 - i, cor, 1.25); por(x + 1 - Math.round(Math.sin(i / 3.2) * 1.6), 17 - i, brilho, 0.85) }
  for (let i = -1; i <= 2; i++) por(x + i, 18, [120, 86, 52])
  por(x, 19, [90, 60, 40])
}

const VERDE: Cor = [118, 156, 74]
const MORTO: Cor = [134, 154, 116]
const AZULADO: Cor = [148, 162, 160]

const RECEITAS: Record<string, Receita> = {
  zumbi: {
    pele: MORTO,
    traje: { ...nada, pano: [84, 88, 102], calca: [72, 66, 60] },
    extra: (p) => {
      cranio(p, MORTO, [236, 226, 150])
      for (const [x, y] of [[-4, 3], [-2, 2], [3, 3], [-5, 5]] as const) p.por(p.m + x, y, [52, 46, 40])
      if (p.dir !== 'cima') { for (let x = -2; x <= 2; x++) p.por(p.m + x + (p.dir === 'lado' ? 2 : 0), 11, PRETO); p.por(p.m + 1, 14, [196, 190, 170]); p.por(p.m, 15, [150, 146, 130]) } // a insígnia
      for (const [x, y] of [[-3, 13], [3, 15], [-2, 17], [2, 18], [-4, 16]] as const) p.por(p.m + x, y, MORTO, 0.7) // rasgos
    },
  },
  goblin: {
    pele: VERDE,
    baixinho: [13, 16, 18, 21],
    traje: { ...nada, pano: [122, 84, 54], calca: [84, 66, 48] },
    extra: (p) => {
      cranio(p, VERDE, [255, 214, 74])
      orelhas(p, VERDE)
      p.faixa(4, p.m - 5, p.m + 5, [178, 52, 44], 1.15, 0.7)
      if (p.dir === 'baixo') { p.por(p.m, 9, VERDE, 0.6); p.por(p.m, 10, VERDE, 1.25); for (const x of [-2, 2]) p.por(p.m + x, 11, [240, 236, 214]); for (let x = -1; x <= 1; x++) p.por(p.m + x, 11, PRETO) }
      if (p.dir === 'lado') { p.por(p.m + 5, 9, VERDE, 1.2); p.por(p.m + 6, 10, VERDE, 1) }
      lamina(p, [176, 182, 184])
    },
  },
  'chefe-goblin': {
    pele: [132, 150, 66],
    baixinho: [18],
    traje: { ...nada, pano: [118, 112, 104], calca: [78, 60, 46] },
    extra: (p) => {
      const pele: Cor = [132, 150, 66]
      cranio(p, pele, [255, 120, 60])
      orelhas(p, pele)
      const ferro: Cor = [142, 138, 130]
      for (const [y, l] of [[1, 3], [2, 5], [3, 5], [4, 6]] as const) p.faixa(y, p.m - l, p.m + l, ferro, 1.2, 0.6)
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.por(p.m + s * (5 + Math.min(i, 2)), 2 - i, OSSO, 1 - i * 0.05)
      for (let y = 12; y <= 21; y++) for (const s of p.dir === 'baixo' ? [-1, 1] : [-1]) p.por(p.m + s * (p.dir === 'cima' ? 0 : 7), y, [122, 46, 104], 0.9)
      if (p.dir === 'baixo') for (const x of [-2, 2]) { p.por(p.m + x, 11, [240, 236, 214]); p.por(p.m + x, 10, [240, 236, 214]) }
      lamina(p, [196, 200, 200])
    },
  },
  bandido: {
    pele: [196, 138, 96],
    traje: { ...nada, cabeca: 'capuz', pano: [92, 76, 66], calca: [62, 58, 62], manto: [74, 66, 76], cabelo: [38, 30, 28] },
    extra: (p) => {
      if (p.dir !== 'cima') for (let y = 9; y <= 12; y++) p.faixa(y, p.m - (p.dir === 'lado' ? 1 : 4), p.m + 4, [148, 46, 42], 1.05, 0.7, false) // lenço no rosto
      lamina(p, [176, 182, 184])
    },
  },
  esqueleto: {
    pele: OSSO,
    traje: { ...nada, pano: [44, 40, 42], calca: [44, 40, 42] },
    extra: (p) => {
      const { por, m, dir, apagar } = p
      cranio(p, OSSO, null, 11)
      if (dir !== 'cima') {
        for (const x of dir === 'baixo' ? [-3, 2] : [2]) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) por(m + x + i, 6 + j, PRETO)
        if (dir === 'baixo') por(m, 9, PRETO)
        for (let x = -2; x <= 2; x++) por(m + x + (dir === 'lado' ? 2 : 0), 11, x % 2 ? PRETO : OSSO)
      }
      for (const y of [13, 15, 17]) { for (let x = -4; x <= 4; x++) por(m + x, y, OSSO, 1.05 - Math.abs(x) * 0.07); for (let x = -3; x <= 3; x++) por(m + x, y + 1, PRETO) }
      for (let y = 12; y < 20; y++) por(m, y, OSSO, 0.85)
      for (let x = -3; x <= 3; x++) por(m + x, 19, OSSO, 0.9)
      for (const s of [-1, 1]) for (let y = 20; y < 25; y++) { por(m + s * 2 + (s > 0 ? 1 : 0), y, OSSO, 0.95); apagar(m + s * 4, y); apagar(m, y) }
      for (const s of dir === 'lado' ? [1] : [-1, 1]) for (let y = 13; y < 19; y++) por(m + s * 6, y, OSSO, y === 16 ? 0.6 : 0.95)
      lamina(p, [150, 142, 124], [120, 92, 70])
    },
  },
  carnical: {
    pele: AZULADO,
    traje: { ...nada, pano: [86, 66, 58], calca: [66, 54, 50] },
    extra: (p) => {
      cranio(p, AZULADO, [255, 70, 50])
      if (p.dir !== 'cima') {
        const dx = p.dir === 'lado' ? 2 : 0
        for (let x = -3; x <= 3; x++) { p.por(p.m + x + dx, 10, PRETO); p.por(p.m + x + dx, 11, x % 2 ? OSSO : PRETO) }
      }
      for (let y = 13; y < 19; y++) for (let x = -3; x <= 3; x++) if ((x * 3 + y * 5) % 7 < 2) p.por(p.m + x, y, AZULADO, 0.62)
      for (const x of p.dir === 'lado' ? [12, 14] : [0, 2, 16, 18]) for (let y = 19; y < 24; y++) p.por(x, y, OSSO, y > 22 ? 0.6 : 1) // garras
    },
  },
  ogro: {
    pele: [186, 150, 104],
    grande: 1.5,
    traje: { ...nada, pano: [186, 150, 104], calca: [104, 78, 54] },
    extra: (p) => {
      const pele: Cor = [186, 150, 104]
      cranio(p, pele, [250, 230, 160], 11)
      for (let x = -3; x <= 3; x++) p.por(p.m + x, 2, [66, 44, 34]) // topete
      p.por(p.m, 1, [66, 44, 34])
      if (p.dir === 'baixo') for (const x of [-2, 2]) { p.por(p.m + x, 10, [240, 236, 214]); p.por(p.m + x, 9, [240, 236, 214], 0.9) }
      for (let y = 13; y < 20; y++) { const l = y > 14 && y < 19 ? 6 : 5; p.faixa(y, p.m - l, p.m + l, pele, 1.15, 0.62) } // barriga
      for (let y = 12; y < 18; y++) p.por(p.m - 4 + (y - 12), y, [84, 60, 42]) // alça
      for (let x = -5; x <= 5; x++) { p.por(p.m + x, 19, [84, 60, 42]); p.por(p.m + x, 20, [128, 92, 58], 1 - Math.abs(x) * 0.05) }
      const X = p.dir === 'baixo' ? 0 : p.dir === 'lado' ? 15 : 18
      for (let y = 5; y < 21; y++) { const l = y < 12 ? 2 : 1; for (let x = -l; x <= (y < 12 ? 1 : 0); x++) p.por(X + x, y, [112, 78, 50], 1.15 - (x + l) * 0.14) } // clava
      for (const [x, y] of [[-2, 6], [1, 8], [-2, 10]] as const) p.por(X + x, y, [190, 190, 186])
    },
  },
  inumano: {
    pele: AZULADO,
    traje: { ...nada, cabeca: 'elmo', arma: 'nenhuma', pano: [74, 82, 98], calca: [52, 54, 64], manto: [44, 52, 84], detalhe: [70, 190, 196] },
    extra: (p) => {
      const aco: Cor = [82, 92, 108]
      for (const [y, l] of [[1, 3], [2, 5], [3, 5], [4, 5], [5, 5], [6, 6]] as const) p.faixa(y, p.m - l, p.m + l, aco, 1.25, 0.6)
      for (let y = -2; y < 1; y++) for (const x of [-4, -2, 0, 2, 4]) if (y > -2 || x % 4 === 0) p.por(p.m + x, y, [196, 174, 96], 1.1 - (y + 2) * 0.1) // coroa
      if (p.dir !== 'cima') {
        for (let y = 7; y < 12; y++) p.faixa(y, p.m - (p.dir === 'lado' ? 2 : 4), p.m + 4, PRETO, 1, 1, false)
        for (const x of p.dir === 'baixo' ? [-3, 2] : [2]) { p.por(p.m + x, 8, [130, 250, 250]); p.por(p.m + x + 1, 8, [70, 190, 196]) }
      }
      lamina(p, [60, 70, 88], [90, 224, 226])
    },
  },
}

/** Tira linhas do corpo: o monstro fica baixinho sem perder o tamanho do ponto. */
function encurtar(q: Quadro, linhas: number[]): Quadro {
  const topo = q.oy - 25 // onde começa o boneco original dentro do quadro
  const [c, g] = novaTela(q.c.width, q.c.height)
  let destino = q.c.height - 1
  for (let y = q.c.height - 1; y >= 0; y--) {
    if (linhas.includes(y - topo)) continue
    g.drawImage(q.c, 0, y, q.c.width, 1, 0, destino--, q.c.width, 1)
  }
  return { c, ox: q.ox, oy: q.oy }
}

function aumentar(q: Quadro, k: number): Quadro {
  const [c, g] = novaTela(Math.round(q.c.width * k), Math.round(q.c.height * k))
  g.drawImage(q.c, 0, 0, c.width, c.height)
  return { c, ox: Math.round(q.ox * k), oy: Math.round(q.oy * k) }
}

const cinza = (f: number, tom: Cor) => (r: number, g: number, b: number): Cor => {
  const l = (r * 0.4 + g * 0.45 + b * 0.15) * f
  return [Math.min(255, l * tom[0]), Math.min(255, l * tom[1]), Math.min(255, l * tom[2])]
}

function bicho(quadros: Quadro[]): Passos {
  // A folha traz [parado, 4 passos]. De frente e de costas, o bicho também aparece de lado.
  const lado = [quadros[0]!, quadros[1]!, quadros[3]!, quadros[4]!]
  return { baixo: lado, cima: lado, lado, esq: lado.map(espelhar) }
}

function rato(folha: Folha): Passos {
  return bicho(folha.capivara.map((q, i) => {
    const pelo = recolorir(q, cinza(1.12, [0.98, 0.94, 0.94]))
    const [c, g] = novaTela(q.c.width + 13, q.c.height)
    for (let t = 0; t < 15; t++) { px(g, '#3a2224', 14 - t, 11 + Math.sin(t / 3 + i) * 2.4, 2, 3); px(g, t % 2 ? '#c98a86' : '#a86a68', 14 - t, 12 + Math.sin(t / 3 + i) * 2.4, 2) }
    g.drawImage(pelo.c, 13, 0)
    px(g, '#3a2c2e', 32, 0, 5, 4)
    px(g, '#c98a86', 33, 1, 3, 2)
    px(g, '#ff5a3a', 40, 5, 1, 1)
    return { c, ox: q.ox + 11, oy: q.oy }
  }))
}

function aranha(): Passos {
  const quadro = (f: number): Quadro => {
    const [c, g] = novaTela(36, 26)
    const perna = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => {
      for (const [a, b, d, e] of [[x0, y0, x1, y1], [x1, y1, x2, y2]] as const) for (let t = 0; t <= 12; t++) { px(g, '#17110f', entre(a, d, t / 12), entre(b, e, t / 12), 2, 2) }
      for (let t = 0; t <= 12; t++) px(g, '#6b4a3a', entre(x0, x1, t / 12), entre(y0, y1, t / 12))
    }
    for (let i = 0; i < 4; i++) {
      const s = ((i + f) % 2) * 2
      perna(19, 12, 8 - i * 1.5 + i * 3, 2 + i * 2 - s, 1 + i * 2, 16 + i * 2.6 - s)
      perna(19, 12, 29 - i, 2 + i * 2 - s, 35 - i * 1.6, 16 + i * 2.6 - s)
    }
    const bola = (cx: number, cy: number, rx: number, ry: number, cor: Cor) => {
      for (let y = -ry; y <= ry; y++) { const l = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.4)) ** 2)); for (let x = -l; x <= l; x++) px(g, `rgb(${vezes(cor, 1.2 - (y / ry) * 0.35 - (x / rx) * 0.25).map(Math.round)})`, cx + x, cy + y) }
    }
    bola(13, 11, 9, 7, [70, 46, 42])
    for (const [x, y] of [[9, 7], [13, 6], [11, 10], [15, 10], [13, 14]] as const) px(g, '#c8862e', x, y, 2, 2)
    bola(24, 14, 5, 5, [92, 62, 52])
    for (const [x, y] of [[25, 12], [27, 12], [26, 14], [28, 14]] as const) px(g, '#ff5040', x, y)
    px(g, '#e8dcc0', 27, 18, 1, 3)
    px(g, '#e8dcc0', 29, 17, 1, 3)
    return { c, ox: 18, oy: 24 }
  }
  const lado = [0, 1, 0, 1].map(quadro)
  return { baixo: lado, cima: lado, lado, esq: lado.map(espelhar) }
}

export function criarMonstro(folha: Folha, id: string): Passos {
  if (id === 'lobo') return bicho(folha.lobo.map((q) => recolorir(q, cinza(1.05, [0.94, 0.98, 1.06]))))
  if (id === 'rato-gigante') return rato(folha)
  if (id === 'aranha-gigante') return aranha()
  const r = RECEITAS[id] ?? RECEITAS.zumbi!
  const passos = (de: number, dir: Pincel['dir']) =>
    folha.boneco.slice(de, de + 4).map((q) => {
      let v = vestir(q, dir, r.traje, r.pele, r.extra)
      if (r.baixinho) v = encurtar(v, r.baixinho)
      if (r.grande) v = aumentar(v, r.grande)
      return v
    })
  const lado = passos(4, 'lado')
  return { baixo: passos(0, 'baixo'), lado, cima: passos(8, 'cima'), esq: lado.map(espelhar) }
}
