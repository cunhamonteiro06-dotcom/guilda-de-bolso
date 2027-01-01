import type { IdDeLugar } from '../conteudo/aventura/lugares'
import { mapaDe } from '../conteudo/aventura/mapas'
import { ajustar, type Ajuste } from '../regras/ajustes'
import { executar } from '../regras/combate'
import type { Acao, Combate, Evento, Resultado } from '../regras/combate-tipos'
import type { Sorteio } from '../regras/dados'
import { voltarDoCombate } from '../regras/descanso'
import { censurar, montarLuta, type PlanoDeLuta } from '../regras/luta'
import type { PersonagemDaMesa } from './tipos'

// As decisões do juiz, sem rede: entra a luta e o pedido, sai a luta nova e o que mostrar.

const NO_DIARIO = 40

export type Acontecimento = Evento & { n: number }

/** A luta inteira, só para o mestre. */
export interface LutaGuardada {
  luta: Combate
  mapa: IdDeLugar
  /** Quantas mudanças já houve. Aponta a situação anterior, para desfazer. */
  passo: number
  /** Número do próximo acontecimento. */
  seq: number
  diario: Acontecimento[]
}

/** O que todos veem. */
export interface LutaPublica {
  luta: Combate
  mapa: IdDeLugar
  diario: Acontecimento[]
}

export type Veredito = { ok: true; guardada: LutaGuardada; publica: LutaPublica } | { ok: false; motivo: string }

const publicar = (g: LutaGuardada): LutaPublica => ({ luta: censurar(g.luta), mapa: g.mapa, diario: g.diario })

function anotar(g: LutaGuardada, luta: Combate, eventos: Evento[], passo: number) {
  const novos = eventos.map((e, i) => ({ ...e, n: g.seq + i }))
  const guardada: LutaGuardada = { ...g, luta, passo, seq: g.seq + novos.length, diario: [...g.diario, ...novos].slice(-NO_DIARIO) }
  return { guardada, publica: publicar(guardada) }
}

const decidir = (g: LutaGuardada, r: Resultado): Veredito => (r.ok ? { ok: true, ...anotar(g, r.combate, r.eventos, g.passo + 1) } : r)

export function abrirLuta({ lugar, grupo, inimigos }: Omit<PlanoDeLuta, 'mapa'> & { lugar: IdDeLugar }, sortear?: Sorteio) {
  const luta = montarLuta({ grupo, mapa: mapaDe(lugar), inimigos }, sortear)
  const primeiro = luta.combatentes[luta.ordem[0]!]!
  return anotar({ luta, mapa: lugar, passo: 0, seq: 1, diario: [] }, luta, [
    { t: 'acao', texto: 'A luta começou!' },
    ...(primeiro.oculto ? [] : [{ t: 'turno' as const, autor: primeiro.id, texto: `Vez de ${primeiro.nome}.` }]),
  ], 0)
}

/** O mestre age por qualquer um que esteja na vez. */
export const julgarAcao = (g: LutaGuardada, acao: Acao, sortear?: Sorteio): Veredito => decidir(g, executar(g.luta, acao, mapaDe(g.mapa), sortear))
export const julgarAjuste = (g: LutaGuardada, a: Ajuste): Veredito => decidir(g, ajustar(g.luta, a, mapaDe(g.mapa)))

/** O pedido vem do aparelho de outra pessoa: nada nele é confiável. */
export function julgarPedido(g: LutaGuardada, { autor, acao }: { autor: string; acao: Acao }, grupo: PersonagemDaMesa[], sortear?: Sorteio): Veredito {
  if (grupo.find((p) => p.id === acao?.autor)?.dono !== autor) return { ok: false, motivo: 'Esse herói não é seu.' }
  if (acao.t === 'mover' && !(Number.isInteger(acao.para?.x) && Number.isInteger(acao.para?.y))) return { ok: false, motivo: 'Não entendi para onde ir.' }
  try {
    return julgarAcao(g, acao, sortear)
  } catch (e) {
    console.error(e)
    return { ok: false, motivo: 'Não entendi esse pedido.' }
  }
}

export function desfazer(g: LutaGuardada, anterior: Combate) {
  return anotar(g, anterior, [{ t: 'acao', texto: 'O mestre desfez a última ação.' }], g.passo - 1)
}

/** Quais fichas a mudança alterou, com os campos novos. */
export function mudancasDosHerois(grupo: PersonagemDaMesa[], antes: Combate, depois: Combate) {
  return grupo.flatMap((p) => {
    const a = antes.combatentes[p.id]
    const d = depois.combatentes[p.id]
    if (!a || !d) return []
    const igual = a.pv === d.pv && a.pocoes === d.pocoes && JSON.stringify([a.espacos, a.usos]) === JSON.stringify([d.espacos, d.usos])
    if (igual) return []
    const { pv, espacos, usos, pocoes } = voltarDoCombate(p, d)
    return [{ id: p.id, pv, espacos, usos, pocoes }]
  })
}
