import { magia } from '../conteudo/magias'
import type { Acao, Combate, Combatente, Mapa, Ponto } from './combate-tipos'
import { lerDados, somarVantagens } from './dados'
import { caminhos, chaveDoPonto, distancia, ocupa, ve } from './espaco'
import { indefeso, motivosDoAtaque, tem } from './motor'
import type { Ataque } from './tipos'

const media = (dano: string) => {
  const { qtd, lados, bonus } = lerDados(dano)
  return (qtd * (lados + 1)) / 2 + bonus
}

/** Quanto o ataque promete: dano médio, com um desconto quando há desvantagem. */
function promessa(c: Combate, eu: Combatente, alvo: Combatente, a: Ataque): number {
  const v = somarVantagens(...motivosDoAtaque(c, eu, alvo, a).map((m) => m.v))
  return (media(a.dano) + (a.extra ? media(a.extra.dano) : 0) + (a.aoAcertar ? 3 : 0)) * (v === 'desvantagem' ? 0.5 : v === 'vantagem' ? 1.3 : 1)
}

interface Opcao {
  acao: Acao
  valor: number
  alvo: Combatente
}

const CHANCE = 0.65 // de um ataque comum acertar ou de alguém não resistir

/** Magias contra um alvo, se valerem mais que o truque ou a arma. */
function magiasDeAtaque(c: Combate, eu: Combatente, alvo: Combatente, mapa: Mapa): Opcao[] {
  return eu.magias.flatMap((id): Opcao[] => {
    const m = magia(id)
    if (!m || m.tempo !== 'acao' || distancia(eu, alvo) > m.alcance || !ve(mapa, eu, alvo)) return []
    if (m.circulo && (c.turno.espacoGasto || eu.espacos[m.circulo - 1]! < 1)) return []
    const e = m.efeito
    let dano = 0
    if (e.t === 'ataque') dano = media(e.dano) * (e.raios ?? 1)
    else if (e.t === 'certeiro') dano = (media(e.dano) * e.dardos) / CHANCE
    else if (e.t === 'resistir' && e.dano && !e.area) dano = media(e.dano)
    if (!dano) return []
    const colado = e.t === 'ataque' && distancia(eu, alvo) <= 1
    // Espaço de magia é precioso: só contra quem ainda aguenta um golpe comum.
    if (m.circulo && alvo.pv < 8) return []
    return [{ acao: { t: 'magia', autor: eu.id, magia: id, circulo: m.circulo, alvos: [alvo.id] }, valor: dano * (colado ? 0.5 : 1), alvo }]
  })
}

/** Socorro e ação bônus: o que fazer antes ou depois do golpe. */
function apoio(c: Combate, eu: Combatente, inimigos: Combatente[], mapa: Mapa): Acao | undefined {
  if (!c.turno.bonus) return
  const caido = Object.values(c.combatentes).find((o) => o.lado === eu.lado && o.pv === 0 && !o.morto && ve(mapa, eu, o))
  if (caido && eu.magias.includes('palavra-curativa') && eu.espacos[0] > 0 && !c.turno.espacoGasto && distancia(eu, caido) <= 12) {
    return { t: 'magia', autor: eu.id, magia: 'palavra-curativa', circulo: 1, alvos: [caido.id] }
  }
  if (caido && eu.pocoes > 0 && distancia(eu, caido) <= 1) return { t: 'pocao', autor: eu.id, alvo: caido.id }
  const fraco = eu.pv <= eu.pvMax / 2
  if (fraco && eu.usos['retomar-o-folego']) return { t: 'habilidade', autor: eu.id, habilidade: 'retomar-o-folego' }
  if (fraco && eu.pocoes > 0) return { t: 'pocao', autor: eu.id, alvo: eu.id }
  const perto = inimigos.find((o) => distancia(eu, o) <= 12 && ve(mapa, eu, o))
  if (perto && tem(eu, 'arma-espiritual')) return { t: 'habilidade', autor: eu.id, habilidade: 'arma-espiritual', alvos: [perto.id] }
  if (perto && perto.pv > 15 && eu.magias.includes('arma-espiritual') && eu.espacos[1] > 0 && !c.turno.espacoGasto && !eu.concentracao) {
    return { t: 'magia', autor: eu.id, magia: 'arma-espiritual', circulo: 2, alvos: [perto.id] }
  }
  return
}

/**
 * Uma boa próxima ação para quem está na vez: ajuda o mestre a mover os monstros e serve de
 * dica para o jogador. É só um conselho, e chamada de novo após cada ação termina em "passar".
 */
export function sugerir(c: Combate, mapa: Mapa): Acao {
  const eu = c.combatentes[c.ordem[c.vez]!]!
  const passar: Acao = { t: 'passar', autor: eu.id }
  if (c.turno.devendoTeste) return { t: 'morte', autor: eu.id }
  if (indefeso(eu)) return passar
  if (tem(eu, 'caido') && c.turno.movimento >= Math.floor(eu.deslocamento / 2)) return { t: 'levantar', autor: eu.id }

  const inimigos = Object.values(c.combatentes).filter((o) => o.lado !== eu.lado && ocupa(o) && o.pv > 0)
  if (!inimigos.length) return passar
  const ajuda = apoio(c, eu, inimigos, mapa)
  if (ajuda) return ajuda

  if (c.turno.acao && eu.usos.teia) {
    const presa = inimigos.find((o) => distancia(eu, o) <= 12 && !tem(o, 'contido') && ve(mapa, eu, o))
    if (presa) return { t: 'magia', autor: eu.id, magia: 'teia', circulo: 0, alvos: [presa.id] }
  }
  const opcoes = inimigos.flatMap((alvo): Opcao[] => [
    ...eu.ataques
      .filter((a) => distancia(eu, alvo) <= (a.longo ?? a.alcance) && ve(mapa, eu, alvo))
      .map((a): Opcao => ({ acao: { t: 'atacar', autor: eu.id, alvo: alvo.id, ataque: a.id }, valor: promessa(c, eu, alvo, a), alvo })),
    ...(c.turno.acao ? magiasDeAtaque(c, eu, alvo, mapa) : []),
  ])
  // No empate, o mais ferido.
  opcoes.sort((p, q) => q.valor - p.valor || p.alvo.pv - q.alvo.pv)
  const melhor = opcoes[0]
  if (melhor) {
    if (c.turno.acao || c.turno.ataques > 0) return melhor.acao
    return eu.usos['surto-de-acao'] ? { t: 'habilidade', autor: eu.id, habilidade: 'surto-de-acao' } : passar
  }

  // Ninguém ao alcance: aproxima-se do inimigo mais perto, pelo caminho de verdade.
  if (tem(eu, 'contido', 'caido')) return passar
  const custos = caminhos(c, eu.id, mapa)
  const ocupado = new Set(Object.values(c.combatentes).filter((o) => o.id !== eu.id && ocupa(o)).map((o) => chaveDoPonto(o.x, o.y)))
  const lugares = [...custos].filter(([k]) => !ocupado.has(k)).map(([k, custo]) => {
    const [x, y] = k.split(',').map(Number)
    return { x: x!, y: y!, custo }
  })
  const meta = lugares.filter((p) => inimigos.some((o) => distancia(p, o) <= 1 && ve(mapa, p, o))).sort((a, b) => a.custo - b.custo)[0]
  if (!meta || !meta.custo) return passar
  const rota = caminhoAte(custos, meta)
  const destino = lugares
    .filter((p) => p.custo > 0 && p.custo <= c.turno.movimento && rota.has(chaveDoPonto(p.x, p.y)))
    .sort((a, b) => b.custo - a.custo)[0]
  if (destino) return { t: 'mover', autor: eu.id, para: { x: destino.x, y: destino.y } }
  return c.turno.acao && c.turno.andou ? { t: 'correr', autor: eu.id } : passar
}

/** Os lugares por onde passa o caminho mais curto até a meta. */
function caminhoAte(custos: Map<string, number>, meta: Ponto & { custo: number }): Set<string> {
  const saida = new Set([`${meta.x},${meta.y}`])
  let { x, y, custo } = meta
  while (custo > 0) {
    let achou = false
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const) {
      if (custos.get(`${x + dx},${y + dy}`) !== custo - 1) continue
      // A diagonal só vale se as duas laterais estiverem abertas.
      if (dx && dy && (!custos.has(`${x + dx},${y}`) || !custos.has(`${x},${y + dy}`))) continue
      x += dx
      y += dy
      custo--
      saida.add(`${x},${y}`)
      achou = true
      break
    }
    if (!achou) break
  }
  return saida
}
