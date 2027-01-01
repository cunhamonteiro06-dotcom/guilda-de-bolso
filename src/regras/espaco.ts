import type { Combate, Combatente, Mapa, Ponto } from './combate-tipos'

/** Distância em quadrados. A diagonal custa o mesmo que andar reto. */
export const distancia = (a: Ponto, b: Ponto) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))

export const metros = (quadrados: number) => `${String(quadrados * 1.5).replace('.', ',')} m`

export const ocupa = (c: Combatente) => !c.morto && !c.oculto
/** Nada pode parar aqui: fora do mapa, parede ou obstáculo baixo. */
export const barrado = (m: Mapa, x: number, y: number) => x < 0 || y < 0 || x >= m.largura || y >= m.altura || m.parede(x, y) || !!m.baixo?.(x, y)
export const deixaPassar = (de: Combatente, outro: Combatente) => outro.morto || outro.pv === 0 || outro.lado === de.lado

const VIZINHOS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const
export const chaveDoPonto = (x: number, y: number) => `${x},${y}`

/** Quantos quadrados custa chegar a cada lugar, contornando paredes e inimigos. */
export function caminhos(combate: Combate, id: string, mapa: Mapa): Map<string, number> {
  const eu = combate.combatentes[id]!
  const inimigos = new Set(
    Object.values(combate.combatentes)
      .filter((o) => o.id !== id && ocupa(o) && !deixaPassar(eu, o))
      .map((o) => chaveDoPonto(o.x, o.y)),
  )
  const custo = new Map([[chaveDoPonto(eu.x, eu.y), 0]])
  const fila: [number, number, number][] = [[eu.x, eu.y, 0]]
  for (let i = 0; i < fila.length; i++) {
    const [x, y, n] = fila[i]!
    for (const [dx, dy] of VIZINHOS) {
      const X = x + dx
      const Y = y + dy
      const k = chaveDoPonto(X, Y)
      if (custo.has(k) || barrado(mapa, X, Y) || inimigos.has(k)) continue
      if (dx && dy && (barrado(mapa, X, y) || barrado(mapa, x, Y))) continue // não corta quina
      custo.set(k, n + 1)
      fila.push([X, Y, n + 1])
    }
  }
  return custo
}

/** Há linha reta sem parede entre os dois pontos? */
export function ve(mapa: Mapa, a: Ponto, b: Ponto): boolean {
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2
  for (let i = 1; i < n; i++) {
    const x = Math.round(a.x + ((b.x - a.x) * i) / n)
    const y = Math.round(a.y + ((b.y - a.y) * i) / n)
    if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue
    if (mapa.parede(x, y)) return false
  }
  return true
}

export type Area = { forma: 'esfera' | 'cone' | 'onda'; tamanho: number }

/** O quadrado está dentro da área? `alvo` é o centro da esfera ou a direção do cone e da onda. */
export function naArea({ forma, tamanho }: Area, origem: Ponto, alvo: Ponto, p: Ponto): boolean {
  if (forma === 'esfera') return Math.hypot(p.x - alvo.x, p.y - alvo.y) <= tamanho + 0.5
  const dx = alvo.x - origem.x
  const dy = alvo.y - origem.y
  const l = Math.hypot(dx, dy)
  if (!l) return false
  const vx = p.x - origem.x
  const vy = p.y - origem.y
  const frente = (vx * dx + vy * dy) / l
  const lado = Math.abs(vx * dy - vy * dx) / l
  if (frente < 0.5 || frente > tamanho + 0.5) return false
  return lado <= (forma === 'cone' ? frente / 2 + 0.01 : tamanho / 2)
}
