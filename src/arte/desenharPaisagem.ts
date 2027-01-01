type Ctx = CanvasRenderingContext2D

const CEU = ['#17384a', '#1b4353', '#20505d', '#2a6068', '#3c7572', '#64957f', '#a5b685', '#e3c684', '#f2ab6c']

function ret(ctx: Ctx, cor: string, x: number, y: number, l = 1, a = 1) {
  ctx.fillStyle = cor
  ctx.fillRect(Math.round(x), Math.round(y), l, a)
}

/** Ruído fixo entre 0 e 1: o mesmo ponto dá sempre o mesmo valor. */
function ruido(n: number) {
  const s = Math.sin(n * 127.1) * 43758.5453
  return s - Math.floor(s)
}

function ceu(ctx: Ctx, largura: number, horizonte: number, tempo: number) {
  // As faixas escuras do alto são as mais largas: é onde fica o texto.
  const topo = (i: number) => Math.round(horizonte * (1 - (1 - i / CEU.length) ** 1.45))
  CEU.forEach((cor, i) => {
    const y = topo(i)
    ret(ctx, cor, 0, y, largura, topo(i + 1) - y + 1)
    const acima = CEU[i - 1]
    if (!acima) return
    // Pontilhado entre as faixas, como nos jogos antigos.
    for (let x = 0; x < largura; x++) {
      if (x % 2 === 0) ret(ctx, acima, x, y)
      if (x % 4 === 1) ret(ctx, acima, x, y + 1)
      if (x % 4 === 3) ret(ctx, cor, x, y - 2)
    }
  })
  for (let i = 0; i < largura / 5; i++) {
    const brilho = ruido(i + 40)
    if ((tempo + i * 7) % 40 < 3) continue
    ret(ctx, brilho > 0.7 ? '#fff4dc' : '#7fb0ab', ruido(i) * largura, ruido(i + 90) * horizonte * 0.42)
  }
}

function sol(ctx: Ctx, cx: number, cy: number, raio: number) {
  for (let y = -raio; y <= 0; y++) {
    const meio = Math.floor(Math.sqrt(raio * raio - y * y))
    ret(ctx, y > -raio * 0.45 ? '#ffd98a' : '#ffeab0', cx - meio, cy + y, meio * 2)
  }
}

function nuvem(ctx: Ctx, x: number, y: number, l: number) {
  ret(ctx, '#f7cf9a', x + 3, y, l - 8, 1)
  ret(ctx, '#f7cf9a', x, y + 1, l, 1)
  ret(ctx, '#d99a77', x + 2, y + 2, l - 3, 1)
}

function relevo(ctx: Ctx, largura: number, altura: number, cor: string, topo: (x: number) => number, luz?: string) {
  for (let x = 0; x < largura; x++) {
    const y = Math.round(topo(x))
    ret(ctx, cor, x, y, 1, altura - y)
    if (luz) ret(ctx, luz, x, y, 1, ruido(x) > 0.5 ? 2 : 1)
  }
}

function pinheiro(ctx: Ctx, x: number, base: number, a: number, cor: string, luz: string) {
  ret(ctx, '#3b2a26', x, base - 2, 1, 3)
  for (let i = 0; i < a; i++) {
    const meio = Math.floor((i % 4) / 2 + i / 4)
    ret(ctx, cor, x - meio, base - 2 - a + i, meio * 2 + 1)
    if (meio > 0) ret(ctx, luz, x + meio, base - 2 - a + i)
  }
}

function casa(ctx: Ctx, x: number, base: number, l: number, a: number, telhado: [string, string], acesa: boolean) {
  ret(ctx, '#d8b48a', x, base - a, l, a)
  ret(ctx, '#a67f64', x, base - a, 2, a)
  ret(ctx, '#6b4636', x, base - a, l)
  ret(ctx, '#6b4636', x + Math.floor(l / 2), base - a, 1, a)
  const ta = Math.ceil(l / 2)
  for (let i = 0; i < ta; i++) ret(ctx, i % 2 ? telhado[0] : telhado[1], x - 1 + i, base - a - 1 - i, l + 2 - i * 2)
  ret(ctx, '#4a2f2a', x + 2, base - 4, 2, 4)
  ret(ctx, acesa ? '#ffd76a' : '#7a5a3e', x + l - 4, base - a + 2, 2, 2)
}

/** A torre de onde o sino foi roubado: os arcos do alto estão vazios. */
function torre(ctx: Ctx, x: number, base: number, fundo: string) {
  const l = 15
  const a = 44
  ret(ctx, '#8f8b80', x, base - a, l, a)
  ret(ctx, '#6a6a68', x, base - a, 5, a)
  ret(ctx, '#b9b29c', x + l - 2, base - a, 2, a)
  for (let i = 0; i < 26; i++) {
    ret(ctx, ruido(i) > 0.5 ? '#7c7970' : '#5b5c5e', x + ruido(i + 5) * (l - 3), base - ruido(i + 11) * (a - 16), 2)
  }
  // campanário aberto
  ret(ctx, '#5b5c5e', x - 2, base - a + 13, l + 4, 2)
  ret(ctx, fundo, x + 3, base - a + 3, 4, 10)
  ret(ctx, fundo, x + 9, base - a + 3, 4, 10)
  ret(ctx, '#3b2a26', x + 2, base - a + 2, l - 4)
  ret(ctx, '#c9a35b', x + 5, base - a + 3, 1, 5) // a corda solta
  ret(ctx, '#5b5c5e', x - 2, base - a - 1, l + 4, 2)
  for (let i = 0; i < 12; i++) {
    const meio = Math.round((12 - i) * 0.75)
    ret(ctx, i % 3 === 0 ? '#7d2f33' : '#a3413a', x + 7 - meio, base - a - 2 - i, meio * 2 + 1)
  }
  ret(ctx, '#e7c873', x + 7, base - a - 18, 1, 5)
  ret(ctx, '#e7c873', x + 6, base - a - 16, 3)
  ret(ctx, '#33262b', x + 5, base - 8, 5, 8)
  ret(ctx, '#33262b', x + 6, base - 9, 3)
}

const PALETA: Record<string, string> = {
  k: '#1d1a24',
  p: '#e9b48c',
  c: '#6b4636',
  m: '#c9ced1',
  n: '#8b949c',
  v: '#c2453f',
  w: '#8a2d35',
  a: '#4a8bd0',
  b: '#2f5f9e',
  o: '#e7c873',
  l: '#fff4dc',
  s: '#cfc3a6',
  g: '#7fae4c',
  h: '#4f7a38',
}

const HEROIS = [
  // guerreiro
  ['..mmmm..', '.mmmmnn.', '.mmmmnn.', '..pppp..', '.vvvvww.', 'mvvvvwwm', 'nvvvvwwn', '.vvvvww.', '.vvvvww.', '..vvww..', '..c..c..', '..k..k..'],
  // maga
  ['...a....', '..aab...', '..aabb..', 'aaaabbbb', '..cccc..', '.aaabbb.', '.aaabbbo', '.aaabbbc', '.aaabbbc', '.aaabbbc', '.aaabbbc', '..k..k.c'],
  // clérigo
  ['..cccc..', '.cccccc.', '.cccccc.', '..pppp..', '.llllss.', 'lloollss', 'lloollss', '.lollss.', '.llllss.', '.llllss.', '.llllss.', '..k..k..'],
  // ladina
  ['...gg...', '..gggh..', '.gggghh.', '.gggghh.', '..gghh..', '.gggghh.', '.gghchh.', '.gchghh.', '.gggghh.', '..gghh..', '..c..c..', '..k..k..'],
]

function heroi(ctx: Ctx, desenho: string[], x: number, y: number, passo: number) {
  desenho.forEach((linha, j) => {
    // Os pés se alternam enquanto o grupo caminha.
    const pes = j === desenho.length - 1
    for (let i = 0; i < linha.length; i++) {
      const cor = PALETA[linha[i]!]
      if (!cor) continue
      const erguido = pes && (i < 4 ? passo === 1 : passo === 3)
      if (!erguido) ret(ctx, cor, x + i, y + j)
    }
  })
}

export function desenharPaisagem(ctx: Ctx, largura: number, altura: number, tempo: number): void {
  const horizonte = altura - 84
  const larga = largura > 220
  ceu(ctx, largura, horizonte - 10, tempo)
  sol(ctx, largura * 0.33, horizonte - 10, 20)
  nuvem(ctx, largura * 0.06, horizonte - 31, 26)
  nuvem(ctx, largura * 0.5, horizonte - 25, 30)
  if (larga) nuvem(ctx, largura * 0.87, horizonte - 33, 30)

  relevo(ctx, largura, altura, '#6f8f7d', (x) => horizonte - 10 - Math.abs(((x + 20) % 58) - 29) * 0.45 - ruido(x >> 2) * 2)
  relevo(ctx, largura, altura, '#44705f', (x) => horizonte + 2 - Math.sin(x / 21) * 6 - Math.sin(x / 9) * 2)

  // colina da vila, com a torre no ponto mais alto
  const topoTorre = largura * 0.74
  const colina = (x: number) => horizonte + 26 - 20 * Math.exp(-(((x - topoTorre) / 44) ** 2)) - Math.sin(x / 26) * 2
  relevo(ctx, largura, altura, '#4d7a3f', colina, '#86a84f')
  for (let i = 0; i < largura / 7; i++) {
    const x = ruido(i + 200) * largura
    if (Math.abs(x - topoTorre) > 22) pinheiro(ctx, x, colina(x) + 3, 9 + ruido(i) * 6, '#2b5440', '#3f6f48')
  }
  torre(ctx, Math.round(topoTorre - 7), Math.round(colina(topoTorre)) + 4, '#d9c98b')

  const telhados: [string, string][] = [
    ['#a3413a', '#7d2f33'],
    ['#b8683b', '#8a4a30'],
    ['#4c6d7a', '#38525f'],
  ]
  const casas = larga ? 11 : 5
  const inicio = topoTorre - (larga ? 118 : 88)
  for (let i = 0; i < casas; i++) {
    const x = Math.round(inicio + i * (larga ? 20 : 17) + ruido(i + 3) * 4)
    if (Math.abs(x + 6 - topoTorre) < 17) continue
    const l = 11 + Math.floor(ruido(i + 8) * 4)
    const acesa = ruido(i + 60) > 0.25 && (tempo + i * 11) % 90 > 2
    casa(ctx, x, Math.round(colina(x + 6)) + 12 + (i % 2) * 5, l, 8 + (i % 3), telhados[i % 3]!, acesa)
  }

  // primeiro plano: campo, estrada e o grupo
  const campo = (x: number) => altura - 38 + Math.sin(x / 34) * 3
  relevo(ctx, largura, altura, '#2f5a3a', campo, '#5f8a42')
  const meio = largura * 0.44
  for (let y = 0; y < 40; y++) {
    const l = 5 + y * 0.75
    const x = meio + Math.sin(y / 11) * 5 - l / 2 - y * 0.25
    const topo = altura - 36 + y
    if (topo < campo(x)) continue
    ret(ctx, '#c79a68', x, topo, Math.round(l))
    ret(ctx, '#9b7350', x, topo, 2)
    if (ruido(y) > 0.6) ret(ctx, '#e0bb86', x + ruido(y + 3) * l * 0.7 + 2, topo, 2)
  }
  for (let i = 0; i < largura / 3; i++) {
    const x = ruido(i + 400) * largura
    const y = campo(x) + 5 + ruido(i + 500) * 30
    if (Math.abs(x - meio) < 20) continue
    ret(ctx, ruido(i) > 0.85 ? '#ffd98a' : '#4c7d40', x, y, 1, 2)
  }
  const passo = Math.floor(tempo / 2) % 4
  HEROIS.forEach((desenho, i) => {
    const x = Math.round(meio - 24 + i * 11)
    const y = altura - 26 + (i % 2) * 5
    ret(ctx, '#234430', x, y + 12, 8)
    heroi(ctx, desenho, x, y, (passo + i) % 4)
  })
}
