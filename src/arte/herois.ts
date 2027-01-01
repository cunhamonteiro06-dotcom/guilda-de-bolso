import type { Folha } from './folhas'
import type { Classe, Visual } from '../regras/tipos'
import { entre, espelhar, limitar, novaTela, vezes, type Cor, type Quadro } from './pixel'

// Os heróis usam o corpo e a caminhada do boneco da folha, com outra roupa,
// outra cabeça e outra arma. Trocar as cores troca a pessoa.

export type Direcao = 'baixo' | 'lado' | 'cima' | 'esq'
export type Passos = Record<Direcao, Quadro[]>

export interface Traje {
  cabeca: 'elmo' | 'capuz' | 'tiara' | 'chapeu' | 'nenhuma'
  arma: 'espada' | 'adagas' | 'maca' | 'cajado' | 'nenhuma'
  pano: Cor
  detalhe: Cor
  manto: Cor
  calca: Cor
  cabelo: Cor
  tunica: boolean
  barba?: boolean
}

const TRAJES: Record<Classe, Traje> = {
  guerreiro: {
    cabeca: 'elmo', arma: 'espada', tunica: false,
    pano: [150, 158, 166], detalhe: [196, 58, 50], manto: [172, 44, 46], calca: [92, 84, 84], cabelo: [60, 42, 34],
  },
  ladino: {
    cabeca: 'capuz', arma: 'adagas', tunica: false,
    pano: [110, 78, 52], detalhe: [226, 190, 96], manto: [74, 118, 66], calca: [70, 62, 54], cabelo: [44, 32, 28],
  },
  clerigo: {
    cabeca: 'tiara', arma: 'maca', tunica: true,
    pano: [226, 214, 186], detalhe: [232, 184, 74], manto: [214, 200, 168], calca: [150, 128, 96], cabelo: [104, 62, 36],
  },
  mago: {
    cabeca: 'chapeu', arma: 'cajado', tunica: true,
    pano: [66, 104, 176], detalhe: [240, 204, 104], manto: [52, 82, 148], calca: [48, 66, 116], cabelo: [206, 200, 190],
  },
}

export const PELES: Cor[] = [
  [226, 172, 130], [196, 138, 96], [158, 102, 68], [112, 70, 48],
]

const CABELOS: Cor[] = [
  [48, 34, 34], [112, 70, 42], [176, 84, 40], [214, 176, 96], [212, 206, 196],
]
const CORES: Cor[] = [
  [172, 44, 46], [58, 94, 172], [74, 118, 66], [118, 70, 140],
]

/** A cor escolhida entra na peça que mais aparece de cada classe. */
function trajeDe(classe: Classe, v: Visual): Traje {
  const base = TRAJES[classe]
  const cor = CORES[v.cor] ?? CORES[0]!
  const comum = { ...base, cabelo: CABELOS[v.cabelo] ?? base.cabelo, barba: v.barba }
  if (classe === 'guerreiro') return { ...comum, manto: cor, detalhe: vezes(cor, 1.14) }
  if (classe === 'ladino') return { ...comum, manto: cor }
  if (classe === 'mago') return { ...comum, manto: vezes(cor, 0.9), pano: vezes(cor, 1.08), calca: vezes(cor, 0.7) }
  return { ...comum, manto: cor }
}

const TOPO = 9 // folga acima do boneco, para o chapéu do mago
const LADO = 4 // folga dos lados, para a arma
const ESCURO: Cor = [30, 22, 26]
const ACO: Cor = [176, 184, 190]
const MADEIRA: Cor = [124, 82, 52]

/** O que um desenho extra pode usar, nas coordenadas do boneco original (19 por 26). */
export interface Pincel {
  por(x: number, y: number, q: Cor, luz?: number): void
  apagar(x: number, y: number): void
  faixa(y: number, a: number, b: number, q: Cor, l0?: number, l1?: number, borda?: boolean): void
  /** O meio da cabeça. */
  m: number
  dir: Exclude<Direcao, 'esq'>
}

export function vestir(base: Quadro, dir: Exclude<Direcao, 'esq'>, t: Traje, pele: Cor, extra?: (p: Pincel) => void): Quadro {
  const L = base.c.width + LADO * 2
  const A = base.c.height + TOPO
  const [c, g] = novaTela(L, A)
  g.drawImage(base.c, LADO, TOPO)
  const im = g.getImageData(0, 0, L, A)
  const d = im.data

  // Coordenadas do boneco original: a folga fica escondida aqui dentro.
  const por = (x: number, y: number, q: Cor, luz = 1) => {
    const X = x + LADO
    const Y = y + TOPO
    if (X < 0 || Y < 0 || X >= L || Y >= A) return
    d.set([q[0] * luz, q[1] * luz, q[2] * luz, 255], (Y * L + X) * 4)
  }
  const apagar = (x: number, y: number) => {
    d[((y + TOPO) * L + x + LADO) * 4 + 3] = 0
  }
  /** Faixa com luz da esquerda para a direita e as pontas em contorno. */
  const faixa = (y: number, a: number, b: number, q: Cor, l0 = 1.15, l1 = 0.7, borda = true) => {
    for (let x = a; x <= b; x++) {
      const ponta = borda && (x === a || x === b)
      por(x, y, q, ponta ? 0.42 : entre(l0, l1, (x - a) / Math.max(1, b - a)))
    }
  }

  const larg = base.c.width
  const cx = dir === 'baixo' ? 9 : 8
  const costas = dir === 'cima'

  for (let y = 0; y < base.c.height; y++) {
    for (let x = 0; x < larg; x++) {
      const i = ((y + TOPO) * L + x + LADO) * 4
      if (!d[i + 3]) continue
      if (y < 8 || (y === 8 && (x < cx - 5 || x > cx + 5))) {
        apagar(x, y) // o chapéu de palha sai
        continue
      }
      const [r, v, b] = [d[i]!, d[i + 1]!, d[i + 2]!]
      const l = (r * 0.3 + v * 0.55 + b * 0.15) / 255
      const mochila = costas ? y >= 10 && y <= 19 && x > 3 && x < larg - 4 : dir === 'lado' && x <= 5 && y >= 9 && y <= 19
      const ehPele = r > 150 && v > 70 && v < r * 0.84 && !mochila
      if (dir === 'lado' && mochila && x < 4) apagar(x, y)
      else if (mochila) por(x, y, y < 12 ? t.cabelo : t.pano, 0.5 + l * 1.1)
      else if (ehPele) por(x, y, pele, 0.5 + l * 0.8)
      else if (y > 11 && y < 20) por(x, y, t.pano, 0.3 + l * 1.7)
      else if (y >= 20 && y < 23) por(x, y, t.calca, 0.35 + l * 1.6)
      else if (y < 12 && l < 0.35) por(x, y, t.cabelo, 0.5 + l * 2)
    }
  }

  // túnica comprida: cobre as pernas até quase o pé
  if (t.tunica) {
    for (let y = 19; y <= 23; y++) {
      const abre = y > 21 ? 1 : 0
      faixa(y, cx - 4 - abre, cx + 4 + abre, t.pano, 1.08, 0.62)
      const estola = t.cabeca === 'tiara' ? t.manto : t.detalhe
      if (dir !== 'cima') for (const x of t.cabeca === 'tiara' ? [-1, 1] : [0]) por(cx + (dir === 'lado' ? 2 : 0) + x, y, estola, 0.95)
      if (y % 2) por(cx - 2, y, t.pano, 0.72)
    }
    faixa(23, cx - 5, cx + 5, t.detalhe, 0.95, 0.6)
  }

  // tronco: cinto, e o símbolo de cada um
  if (!costas) {
    for (let x = cx - 3; x <= cx + 3; x++) por(x, 18, t.cabeca === 'tiara' ? t.detalhe : ESCURO, 1.3)
    por(cx, 18, t.detalhe, 1.15)
    if (dir === 'baixo' && t.cabeca === 'elmo') for (let y = 13; y < 21; y++) for (let x = -1; x <= 1; x++) por(cx + x, y, t.detalhe, x < 0 ? 1.05 : x ? 0.7 : 0.9)
    if (dir === 'baixo' && t.cabeca === 'tiara') for (const [x, y] of [[0, 13], [0, 14], [0, 15], [0, 16], [-1, 14], [1, 14]] as const) por(cx + x, y, t.detalhe)
  }

  // capa: inteira nas costas, uma borda de lado, duas pontas de frente
  const temCapa = t.cabeca === 'elmo' || t.cabeca === 'capuz'
  if (temCapa) {
    if (costas) {
      for (let y = 12; y <= 22; y++) {
        const abre = Math.floor((y - 12) / 5)
        faixa(y, cx - 4 - abre, cx + 5 + abre, t.manto, 1.15, 0.66)
        for (const x of [-2, 1, 3]) por(cx + x, y, t.manto, 0.74)
      }
    } else if (dir === 'lado') for (let y = 12; y <= 21; y++) faixa(y, 2 - (y > 17 ? 1 : 0), 5, t.manto, 1.1, 0.75)
    else for (let y = 13; y <= 20; y++) for (const s of [-1, 1]) por(cx + s * 7, y, t.manto, s < 0 ? 0.95 : 0.6)
    if (!costas) faixa(12, cx - 4, cx + 4, t.manto, 1.2, 0.8)
  }

  // cabeça
  const m = cx
  const cabelo = (y: number, a: number, b: number) => faixa(y, m + a, m + b, t.cabelo, 1.5, 0.9)
  if (t.cabeca === 'elmo') {
    faixa(1, m - 2, m + 2, ACO, 1.2, 0.9)
    faixa(2, m - 4, m + 4, ACO, 1.35, 0.85)
    for (const y of [3, 4, 5, 6]) faixa(y, m - 5, m + 5, ACO, 1.4 - y * 0.06, 0.66)
    faixa(7, m - 6, m + 6, ACO, 1, 0.55)
    for (let y = -1; y < 5; y++) por(m + (dir === 'lado' ? -1 : 0), y, t.detalhe, 1.2 - y * 0.05) // penacho
    por(m - 2, 3, [240, 244, 246])
    if (costas) for (const y of [8, 9, 10]) faixa(y, m - 5, m + 5, ACO, 0.95, 0.5)
    else for (const y of [8, 9, 10]) { por(m - 5, y, ACO, 0.8); if (dir === 'baixo') por(m + 5, y, ACO, 0.55); por(m + (dir === 'lado' ? 4 : 0), y - 1, ACO, 0.7) }
  } else if (t.cabeca === 'capuz') {
    faixa(1, m - 2, m + 2, t.manto, 1.25, 0.9)
    faixa(2, m - 4, m + 4, t.manto, 1.3, 0.85)
    for (const y of [3, 4, 5]) faixa(y, m - 5, m + 5, t.manto, 1.3 - y * 0.03, 0.66)
    faixa(6, m - 6, m + 6, t.manto, 1.1, 0.6)
    if (costas) for (let y = 7; y < 12; y++) faixa(y, m - 6 + (y > 9 ? 1 : 0), m + 6 - (y > 9 ? 1 : 0), t.manto, 1.05, 0.55)
    else {
      for (let y = 7; y < 12; y++) { por(m - 6, y, t.manto, 0.45); por(m - 5, y, t.manto, 1); if (dir === 'baixo') { por(m + 5, y, t.manto, 0.7); por(m + 6, y, t.manto, 0.4) } else for (const x of [-4, -3, -2]) por(m + x, y, t.manto, 0.85 + x * 0.05) }
      faixa(7, m - 4, m + 4, ESCURO, 1, 1, false) // sombra do capuz sobre os olhos
    }
  } else if (t.cabeca === 'tiara') {
    faixa(2, m - 3, m + 3, t.cabelo, 1.6, 1.05)
    cabelo(3, -5, 5)
    cabelo(4, -5, 5)
    faixa(5, m - 5, m + 5, t.detalhe, 1.25, 0.8)
    if (!costas) por(m + (dir === 'lado' ? 3 : 0), 5, [120, 214, 222])
    cabelo(6, -6, 6)
    cabelo(7, -6, 6)
    if (costas) for (let y = 8; y < 14; y++) cabelo(y, -5, 5)
    else for (let y = 8; y < 13; y++) { por(m - 5, y, t.cabelo, 1.2); if (dir === 'baixo') por(m + 5, y, t.cabelo, 0.8); else { por(m - 4, y, t.cabelo, 1.1); por(m - 3, y, t.cabelo, 0.95) } }
  } else if (t.cabeca === 'chapeu') {
    // a ponta do chapéu cai para um lado
    const ponta = [[-8, 3, 4], [-7, 2, 4], [-6, 1, 4], [-5, 0, 3], [-4, -1, 3], [-3, -2, 3], [-2, -2, 3], [-1, -3, 3], [0, -3, 4], [1, -4, 4], [2, -4, 4]] as const
    for (const [y, a, b] of ponta) faixa(y, m + a, m + b, t.manto, 1.35, 0.72)
    faixa(3, m - 5, m + 5, t.detalhe, 1.1, 0.7)
    faixa(4, m - 7, m + 7, t.manto, 1.35, 0.72)
    faixa(5, m - 9, m + 9, t.manto, 1.2, 0.6)
    faixa(6, m - 7, m + 7, t.manto, 0.7, 0.42)
    cabelo(7, -5, 5)
    if (costas) for (let y = 8; y < 14; y++) cabelo(y, -5, 5)
    else if (dir === 'baixo') { for (let y = 8; y < 13; y++) { por(m - 5, y, t.cabelo); por(m + 5, y, t.cabelo, 0.7) } }
    else { for (let y = 8; y < 13; y++) for (const x of [-4, -3]) por(m + x, y, t.cabelo); }
  }

  if (t.barba && !costas) {
    const longa = t.cabeca === 'chapeu' ? 16 : 14
    if (dir === 'baixo') for (let y = 11; y < longa; y++) for (let x = -2 + Math.max(0, y - 13); x <= 2 - Math.max(0, y - 13); x++) por(m + x, y, t.cabelo, 1.1 - (x + 2) * 0.07)
    else for (let y = 11; y < longa - 1; y++) for (let x = 1; x <= 4 - Math.max(0, y - 12); x++) por(m + x, y, t.cabelo, 1.05)
  }

  // arma na mão
  // De lado, a arma vai à frente do corpo para não cobrir o rosto.
  const mao = dir === 'baixo' ? 1 : dir === 'lado' ? (t.arma === 'adagas' ? cx + 5 : cx + 8) : larg - 1
  if (t.arma === 'espada') {
    for (let y = 6; y < 17; y++) { por(mao - 1, y, ACO, 1.3); por(mao, y, ACO, 0.8) }
    por(mao - 1, 5, ACO, 1.1)
    for (let x = -3; x <= 2; x++) por(mao + x, 17, t.detalhe, 0.9)
    por(mao - 1, 18, MADEIRA); por(mao - 1, 19, MADEIRA, 0.8)
  } else if (t.arma === 'adagas') {
    for (const m2 of dir === 'lado' ? [mao] : [1, larg - 2]) { for (let y = 20; y < 24; y++) por(m2, y, ACO, 1.35 - (y - 20) * 0.1); por(m2 - 1, 19, t.detalhe); por(m2, 19, t.detalhe); por(m2 + 1, 19, t.detalhe, 0.8) }
  } else if (t.arma === 'maca') {
    for (let y = 15; y < 23; y++) por(mao - 1, y, MADEIRA, 1.1)
    for (let y = 10; y < 15; y++) for (let x = -3; x <= 1; x++) if (Math.hypot(x + 1, y - 12) < 2.6) por(mao + x, y, t.detalhe, 1.2 - (x + 3) * 0.12 - (y - 10) * 0.05)
  } else if (t.arma === 'cajado') {
    for (let y = 2; y < 25; y++) por(mao - 1, y, MADEIRA, y % 5 === 0 ? 0.8 : 1.1)
    for (let y = -3; y < 2; y++) for (let x = -3; x <= 1; x++) { const r = Math.hypot(x + 1, y + 1); if (r < 2.6) por(mao + x, y, r < 1.3 ? [226, 255, 250] : [92, 206, 214]) }
  }

  extra?.({ por, apagar, faixa, m, dir })
  for (let i = 0; i < d.length; i++) d[i] = limitar(d[i]!, 0, 255)
  g.putImageData(im, 0, 0)
  return { c, ox: base.ox + LADO, oy: base.oy + TOPO }
}

export function criarHeroi(folha: Folha, classe: Classe, visual: Visual): Passos {
  const traje = trajeDe(classe, visual)
  const pele = PELES[visual.pele] ?? PELES[0]!
  const b = folha.boneco
  const passos = (de: number, dir: Exclude<Direcao, 'esq'>) => b.slice(de, de + 4).map((q) => vestir(q, dir, traje, pele))
  const lado = passos(4, 'lado')
  return { baixo: passos(0, 'baixo'), lado, cima: passos(8, 'cima'), esq: lado.map(espelhar) }
}
