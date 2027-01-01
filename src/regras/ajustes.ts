import { monstro } from '../conteudo/monstros'
import { combatenteDoMonstro, conferirFim, novoTurno } from './combate'
import type { Combate, Condicao, Mapa, Ponto, Resultado } from './combate-tipos'
import { barrado, chaveDoPonto } from './espaco'
import { lugaresOcupados, lugarLivre } from './luta'
import { cair, desmarcar, diz, marcar, morrer, Recusa, sarar, type Cena } from './motor'

/** O que o mestre pode mudar a qualquer momento, fora das regras. */
export type Ajuste =
  | { t: 'vida'; alvo: string; pv: number }
  | { t: 'marca'; alvo: string; marca: Condicao; liga: boolean }
  | { t: 'lugar'; alvo: string; x: number; y: number }
  | { t: 'vez' | 'revelar' | 'tirar'; alvo: string }
  | { t: 'chegar'; monstro: string; perto: Ponto }

function mudarVida(s: Cena, id: string, pv: number) {
  const o = s.c.combatentes[id]!
  const novo = Math.max(0, Math.min(o.pvMax, Math.round(pv)))
  if (novo === o.pv && !o.morto) return
  if (novo > 0) {
    o.morto = false
    if (novo > o.pv) return sarar(s, o, novo - o.pv)
    o.pv = novo
    return diz(s, { t: 'dano', alvo: id, texto: `O mestre ajustou a vida de ${o.nome}.` })
  }
  if (o.lado === 'monstros') morrer(s, o)
  else if (!o.morte && !o.morto) cair(s, o)
}

export function ajustar(combate: Combate, a: Ajuste, mapa: Mapa): Resultado {
  const s: Cena = { c: structuredClone(combate), ev: [], mapa, sortear: () => 1 }
  const { c } = s
  try {
    if (a.t !== 'chegar' && !c.combatentes[a.alvo]) throw new Recusa('Esse alvo não está na luta.')
    switch (a.t) {
      case 'vida': mudarVida(s, a.alvo, a.pv); break
      case 'marca': {
        const o = c.combatentes[a.alvo]!
        if (a.liga) marcar(s, o, { id: a.marca })
        else desmarcar(s, o, (m) => m.id === a.marca)
        break
      }
      case 'lugar': {
        if (barrado(mapa, a.x, a.y)) throw new Recusa('Ninguém cabe nesse lugar.')
        const outros = Object.values(c.combatentes).filter((o) => o.id !== a.alvo)
        if (lugaresOcupados(outros).has(chaveDoPonto(a.x, a.y))) throw new Recusa('Esse lugar está ocupado.')
        Object.assign(c.combatentes[a.alvo]!, { x: a.x, y: a.y })
        break
      }
      case 'vez': {
        const o = c.combatentes[a.alvo]!
        c.vez = c.ordem.indexOf(a.alvo)
        c.turno = novoTurno(o)
        diz(s, { t: 'turno', autor: o.id, texto: `Vez de ${o.nome}.` })
        break
      }
      case 'revelar': {
        const o = c.combatentes[a.alvo]!
        const p = lugarLivre(mapa, o, lugaresOcupados(Object.values(c.combatentes)))
        Object.assign(o, { oculto: false, x: p.x, y: p.y })
        diz(s, { t: 'acao', autor: o.id, texto: `${o.nome} apareceu!` })
        break
      }
      case 'tirar': {
        const i = c.ordem.indexOf(a.alvo)
        if (c.ordem.length < 2) throw new Recusa('Para acabar com a luta, use Encerrar.')
        delete c.combatentes[a.alvo]
        c.ordem.splice(i, 1)
        if (i < c.vez) c.vez--
        else if (i === c.vez) {
          c.vez %= c.ordem.length
          c.turno = novoTurno(c.combatentes[c.ordem[c.vez]!]!)
        }
        break
      }
      case 'chegar': {
        const m = monstro(a.monstro)
        const iguais = Object.values(c.combatentes).filter((o) => o.figura.de === 'monstro' && o.figura.id === m.id).length
        const maior = Math.max(0, ...Object.keys(c.combatentes).map((k) => Number(/^m(\d+)$/.exec(k)?.[1] ?? 0)))
        const nome = iguais ? `${m.nome} ${iguais + 1}` : m.nome
        const o = combatenteDoMonstro(`m${maior + 1}`, m, lugarLivre(mapa, a.perto, lugaresOcupados(Object.values(c.combatentes))), nome)
        c.combatentes[o.id] = o
        c.ordem.push(o.id)
        diz(s, { t: 'acao', autor: o.id, texto: `${nome} entrou na luta.` })
        break
      }
    }
    // O fim depende de quem está de pé agora: um ajuste pode acabar com a luta ou reabri-la.
    c.fim = undefined
    conferirFim(s)
    if (c.fim === combate.fim) s.ev = s.ev.filter((e) => e.t !== 'fim')
    return { ok: true, combate: c, eventos: s.ev }
  } catch (e) {
    if (e instanceof Recusa) return { ok: false, motivo: e.message }
    throw e
  }
}
