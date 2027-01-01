import { novaTela, type Cor, type Ctx } from './pixel'

// Cor de cinema: pega o quadro pronto e refaz contraste, cor, halo, vinheta e
// grão na placa de vídeo. Sem WebGL, faz uma versão simples por camadas.

interface Clima {
  preto: number
  ganho: number
  pivo: number
  curva: number
  sat: number
  halo: number
  vin: number
  piso: Cor
  som: Cor
  alto: Cor
}

export const NOITE: Clima = {
  preto: 0.004, ganho: 1.3, pivo: 0.16, curva: 1.1, sat: 0.88, halo: 0.5, vin: 0.6,
  piso: [0, 0.013, 0.017], som: [0.7, 1.03, 1.08], alto: [1.12, 1, 0.84],
}

/** Tabuleiro: mais claro e sem escurecer as bordas, para ninguém sumir no canto. */
export const LUTA: Clima = { ...NOITE, ganho: 1.24, halo: 0.34, vin: 0.16 }

const VERTICE =
  'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'
const PIXEL = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v; uniform sampler2D u; uniform vec2 tam; uniform vec3 piso, som, alto;
uniform float preto, ganho, pivo, curva, sat, halo, vin, grao, t;
float luz(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
vec3 brilha(vec2 d) {
  vec3 s = max(texture2D(u, v + d / tam).rgb - preto, 0.) * ganho;
  return min(s, 1.2) * smoothstep(.82, 1.25, max(s.r, max(s.g, s.b)));
}
void main() {
  vec3 c = max(texture2D(u, v).rgb - preto, 0.) * ganho;
  c = pivo * pow(c / pivo + .0001, vec3(curva));
  float L = luz(c), quente = max(0., c.r - (c.g + c.b) * .5);
  float verde = max(0., c.g - max(c.r, c.b)), azul = max(0., c.b - max(c.r, c.g));
  c += vec3(.22, .02, -.1) * quente;  // pele, telha, fogo e terra ganham força
  c += vec3(-.1, -.46, .03) * verde;  // a mata fica mais fechada e fria
  c += vec3(-.05, .24, -.2) * azul;   // azul vira petróleo
  c *= mix(som, alto, smoothstep(.04, .62, L) * (1. - min(verde * 3.2, .8)));
  L = luz(c); c = max(mix(vec3(L), c, sat), 0.);
  c += piso * (1. - min(L * 3., 1.));
  vec3 h = vec3(0.);
  for (int i = 0; i < 8; i++) {
    float g = float(i) * .7854; vec2 d = vec2(cos(g), sin(g));
    h += brilha(d * 2.5) * .075 + brilha(d.yx * 5.5 + d * 1.2) * .05;
  }
  h *= vec3(1.08, .8, .58) * halo;
  c = 1. - (1. - min(c, 1.)) * (1. - min(h, 1.)) + max(c - 1., 0.);
  c = mix(c, .74 + .26 * (1. - exp((.74 - c) / .26)), step(.74, c)); // a luz forte chega macia no branco
  vec2 q = (v - .5) * 2.; c *= 1. - vin * smoothstep(.32, 1.9, dot(q, q));
  vec2 p = floor(v * tam); vec3 f = fract(vec3(p.xyx) * .1031 + t * .0137); f += dot(f, f.yzx + 33.33);
  c += (fract((f.x + f.y) * f.z) - .5) * grao * smoothstep(-.02, .22, luz(c)) * (1. - .6 * luz(c));
  gl_FragColor = vec4(c, 1.);
}`

const NUMEROS = ['preto', 'ganho', 'pivo', 'curva', 'sat', 'halo', 'vin'] as const
const CORES = ['piso', 'som', 'alto'] as const

export interface Cinema {
  revelar(fonte: HTMLCanvasElement, clima: Clima, tempo: number): void
}

function comPlaca(tela: HTMLCanvasElement): Cinema | null {
  const gl = tela.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return null
  const programa = gl.createProgram()
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PIXEL]] as const) {
    const s = gl.createShader(tipo)!
    gl.shaderSource(s, texto)
    gl.compileShader(s)
    gl.attachShader(programa, s)
  }
  gl.linkProgram(programa)
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null
  gl.useProgram(programa)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const a = gl.getAttribLocation(programa, 'a')
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const u = (nome: string) => gl.getUniformLocation(programa, nome)
  const local = Object.fromEntries([...NUMEROS, ...CORES, 'tam', 'grao', 't'].map((n) => [n, u(n)]))

  return {
    revelar(fonte, clima, tempo) {
      if (gl.isContextLost()) return
      if (tela.width !== fonte.width || tela.height !== fonte.height) {
        tela.width = fonte.width
        tela.height = fonte.height
      }
      gl.viewport(0, 0, tela.width, tela.height)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fonte)
      for (const n of NUMEROS) gl.uniform1f(local[n]!, clima[n])
      for (const n of CORES) gl.uniform3fv(local[n]!, clima[n])
      gl.uniform2f(local.tam!, tela.width, tela.height)
      gl.uniform1f(local.grao!, 0.055)
      gl.uniform1f(local.t!, Math.floor(tempo * 12) % 61)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

function porCamadas(tela: HTMLCanvasElement): Cinema {
  const g = tela.getContext('2d') as Ctx
  let vinheta: HTMLCanvasElement | undefined
  return {
    revelar(fonte, clima) {
      const { width: l, height: a } = fonte
      if (tela.width !== l || tela.height !== a || !vinheta) {
        tela.width = l
        tela.height = a
        const [c, v] = novaTela(l, a)
        const d = v.createRadialGradient(l / 2, a / 2, Math.min(l, a) * 0.35, l / 2, a / 2, Math.hypot(l, a) * 0.55)
        d.addColorStop(0, 'rgba(8,12,14,0)')
        d.addColorStop(1, 'rgba(8,12,14,.62)')
        v.fillStyle = d
        v.fillRect(0, 0, l, a)
        vinheta = c
      }
      const camada = (modo: GlobalCompositeOperation, cor: Cor) => {
        g.globalCompositeOperation = modo
        g.fillStyle = `rgb(${cor.map((v) => Math.round(Math.min(1, v) * 255))})`
        g.fillRect(0, 0, l, a)
      }
      g.globalCompositeOperation = 'source-over'
      g.drawImage(fonte, 0, 0)
      const k = 1 - 1 / clima.ganho
      camada('color-dodge', [k, k, k])
      const maior = Math.max(...clima.alto)
      camada('multiply', [clima.alto[0] / maior, clima.alto[1] / maior, clima.alto[2] / maior])
      camada('screen', [clima.piso[0] * 1.6, clima.piso[1] * 1.6, clima.piso[2] * 1.6])
      g.globalCompositeOperation = 'source-over'
      g.drawImage(vinheta, 0, 0)
    },
  }
}

export function ligarCinema(tela: HTMLCanvasElement): Cinema {
  return comPlaca(tela) ?? porCamadas(tela)
}
