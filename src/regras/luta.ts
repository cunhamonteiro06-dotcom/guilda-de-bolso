import { monstro } from '../conteudo/monstros'
import { combatenteDoHeroi, combatenteDoMonstro, iniciarCombate } from './combate'
import type { Combate, Combatente, Mapa, Ponto } from './combate-tipos'
import type { Sorteio } from './dados'
import { voltarDoCombate } from './descanso'
import { barrado, chaveDoPonto, ocupa } from './espaco'
import { ATRIBUTOS, type Personagem, type PorAtributo } from './tipos'

/** O lugar livre mais perto do desejado. */
export function lugarLivre(mapa: Mapa, perto: Ponto, ocupados: Set<string>): Ponto {
  const visto = new Set([chaveDoPonto(perto.x, perto.y)])
  const fila = [perto]
  for (const p of fila) {
    if (!barrado(mapa, p.x, p.y) && !ocupados.has(chaveDoPonto(p.x, p.y))) return p
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) {
      const q = { x: p.x + dx, y: p.y + dy }
      const k = chaveDoPonto(q.x, q.y)
      if (visto.has(k) || q.x < 0 || q.y < 0 || q.x >= mapa.largura || q.y >= mapa.altura) continue
      visto.add(k)
      fila.push(q)
    }
  }
  return perto
}

export const lugaresOcupados = (quem: Combatente[]) => new Set(quem.filter(ocupa).map((o) => chaveDoPonto(o.x, o.y)))

export interface PlanoDeLuta {
  grupo: (Personagem & { id: string })[]
  mapa: Mapa & { herois: Ponto[]; monstros: Ponto[]; escondidos: Ponto[] }
  inimigos: { monstro: string; quantos: number; oculto?: boolean }[]
}

/** Põe todo mundo no mapa e rola a iniciativa. */
export function montarLuta({ grupo, mapa, inimigos }: PlanoDeLuta, sortear?: Sorteio): Combate {
  const quem: Combatente[] = []
  const tomados = new Set<string>()
  const lugar = (marcados: Ponto[], i: number) => {
    const p = lugarLivre(mapa, marcados[Math.min(i, marcados.length - 1)] ?? { x: mapa.largura >> 1, y: mapa.altura >> 1 }, tomados)
    tomados.add(chaveDoPonto(p.x, p.y))
    return p
  }
  grupo.forEach((p, i) => quem.push(combatenteDoHeroi(p.id, p, lugar(mapa.herois, i))))
  let n = 0
  const usados = { visiveis: 0, ocultos: 0 }
  for (const { monstro: tipo, quantos, oculto } of inimigos) {
    for (let i = 0; i < quantos; i++) {
      const m = monstro(tipo)
      const onde = oculto && mapa.escondidos.length ? lugar(mapa.escondidos, usados.ocultos++) : lugar(mapa.monstros, usados.visiveis++)
      quem.push({ ...combatenteDoMonstro(`m${++n}`, m, onde, quantos > 1 ? `${m.nome} ${i + 1}` : m.nome), ...(oculto && { oculto }) })
    }
  }
  return iniciarCombate(quem, sortear)
}

const ZERO = Object.fromEntries(ATRIBUTOS.map((a) => [a, 0])) as PorAtributo

/**
 * A luta como os jogadores podem ver. Monstros vão sem nenhum número, e quem está escondido nem vai:
 * nem quem olhar os dados do site descobre.
 */
export function censurar(c: Combate): Combate {
  const combatentes: Record<string, Combatente> = {}
  for (const o of Object.values(c.combatentes)) {
    if (o.oculto) continue
    if (o.lado === 'herois') {
      combatentes[o.id] = o
      continue
    }
    const parte = o.pv / o.pvMax
    combatentes[o.id] = {
      id: o.id, figura: o.figura, nome: o.nome, trata: o.trata, lado: o.lado, tipo: o.tipo, x: o.x, y: o.y, morto: o.morto,
      situacao: parte >= 1 ? 'inteiro' : parte > 1 / 3 ? 'ferido' : 'grave',
      marcas: o.marcas.map(({ id, de }) => ({ id, ...(de && { de }) })),
      pv: o.morto ? 0 : 1, pvMax: 1, ca: 0, nivel: 1, modificadores: ZERO, salvaguardas: ZERO, furtividade: 0, medicina: 0,
      iniciativa: 0, deslocamento: 0, ataques: [], ataquesPorAcao: 1, critico: 20, magias: [], espacos: [0, 0], habilidades: [], usos: {},
      tracos: [], resiste: [], imune: [], vulneravel: [], imuneACondicao: [], pocoes: 0,
    }
  }
  const ordem = c.ordem.filter((id) => combatentes[id])
  return { ...c, combatentes, ordem, vez: ordem.indexOf(c.ordem[c.vez]!) }
}

/** O que a luta deixa na ficha. Na vitória, quem caiu acorda com 1 de vida. */
export function encerrar(p: Personagem, c: Combatente, fim: Combate['fim']): Personagem {
  const q = voltarDoCombate(p, c)
  return fim === 'herois' && q.pv === 0 && !c.morto ? { ...q, pv: 1 } : q
}
