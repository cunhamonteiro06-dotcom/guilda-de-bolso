import { magia, type Efeito, type Magia } from '../conteudo/magias'
import type { Acao, Combatente, Marca, Ponto } from './combate-tipos'
import { gastarAcao, gastarBonus } from './gastos'
import { lerDados } from './dados'
import { distancia, naArea, ve } from './espaco'
import { desmarcar, diz, ferir, marcar, pararConcentracao, Recusa, resistir, rolarAcerto, rolarDano, sarar, tem, type Cena } from './motor'

type Pedido = Extract<Acao, { t: 'magia' }>

/** "2d8" com "+1d8" por círculo acima do mínimo. */
function reforcar(dano: string, m: Magia, acima: number): string {
  if (!m.acima || m.acima === 'alvo' || !acima) return dano
  const base = lerDados(dano)
  const mais = lerDados(m.acima)
  return `${base.qtd + mais.qtd * acima}d${base.lados}${base.bonus ? `+${base.bonus}` : ''}`
}

const maximoDeAlvos = (e: Efeito, mais: number): number =>
  e.t === 'ataque' ? (e.raios ?? 1) + (e.raios ? mais : 0) : e.t === 'certeiro' ? e.dardos + mais : e.t === 'protege' ? e.alvos + mais : 1

function escolherAlvos(s: Cena, eu: Combatente, m: Magia, a: Pedido, mais: number): Combatente[] {
  const ids = a.alvos ?? []
  const max = maximoDeAlvos(m.efeito, mais)
  if (!ids.length) throw new Recusa('Escolha um alvo.')
  if (ids.length > max) throw new Recusa(max === 1 ? 'Escolha só um alvo.' : `Escolha no máximo ${max} alvos.`)
  const ofensiva = m.efeito.t === 'ataque' || m.efeito.t === 'certeiro' || m.efeito.t === 'resistir' || m.efeito.t === 'arma-espiritual'
  return ids.map((id) => {
    const alvo = s.c.combatentes[id]
    if (!alvo) throw new Recusa('Esse alvo não está na luta.')
    if (alvo.morto) throw new Recusa(`${alvo.nome} ${alvo.lado === 'herois' ? 'está morto' : 'já foi derrotado'}.`)
    if (ofensiva && alvo === eu) throw new Recusa('Escolha outro alvo.')
    if (distancia(eu, alvo) > m.alcance) throw new Recusa(`${alvo.nome} está fora do alcance.`)
    if (!ve(s.mapa, eu, alvo)) throw new Recusa(`Há algo no caminho: não dá para ver ${alvo.nome}.`)
    return alvo
  })
}

/** Quem a área pega. Ninguém é atingido através da parede. */
export function atingidos(s: Pick<Cena, 'c' | 'mapa'>, eu: Combatente, e: Extract<Efeito, { t: 'resistir' }>, ponto: Ponto): Combatente[] {
  const area = e.area!
  const origem = area.forma === 'esfera' ? ponto : eu
  return Object.values(s.c.combatentes).filter(
    (o) => !o.morto && (area.forma === 'esfera' || o !== eu) && !(e.soInimigos && o.lado === eu.lado) && naArea(area, eu, ponto, o) && ve(s.mapa, origem, o),
  )
}

function empurrar(s: Cena, de: Ponto, alvo: Combatente, quadrados: number) {
  const dx = Math.sign(alvo.x - de.x)
  const dy = Math.sign(alvo.y - de.y)
  for (let i = 0; i < quadrados; i++) {
    const x = alvo.x + dx
    const y = alvo.y + dy
    const fora = x < 0 || y < 0 || x >= s.mapa.largura || y >= s.mapa.altura
    if (fora || s.mapa.parede(x, y) || Object.values(s.c.combatentes).some((o) => o !== alvo && !o.morto && o.x === x && o.y === y)) return
    alvo.x = x
    alvo.y = y
  }
}

const assinar = (m: Omit<Marca, 'de'>, eu: Combatente, concentracao?: boolean): Marca => ({
  ...structuredClone(m),
  de: eu.id,
  ...(concentracao && { concentracao }),
  ...(m.prazo && { prazo: { ...m.prazo, quem: m.prazo.quem === 'autor' ? eu.id : m.prazo.quem } }),
})

const ataqueDe = (eu: Combatente, m: Magia) => ({ nome: m.nome, bonus: eu.conjuracao?.ataque ?? 0, alcance: m.alcance, distancia: m.alcance > 1 })

export function golpeDaArmaEspiritual(s: Cena, eu: Combatente, alvo: Combatente, dano: string) {
  const { acertou, critico } = rolarAcerto(s, eu, alvo, { nome: 'Arma espiritual', bonus: eu.conjuracao!.ataque, alcance: 12 })
  if (acertou) ferir(s, alvo, [{ valor: rolarDano(s, dano, critico) + eu.conjuracao!.mod, tipo: 'forca' }], critico)
}

function aplicar(s: Cena, eu: Combatente, m: Magia, a: Pedido, alvos: Combatente[]) {
  const e = m.efeito
  const mais = a.circulo - m.circulo
  const potente = m.circulo === 0 && eu.habilidades.includes('truque-potente')

  switch (e.t) {
    case 'ataque': {
      const raios = (e.raios ?? 1) + (e.raios ? mais : 0)
      for (let i = 0; i < raios; i++) {
        const alvo = alvos[i % alvos.length]!
        if (alvo.morto) continue
        const { acertou, critico } = rolarAcerto(s, eu, alvo, ataqueDe(eu, m))
        if (!acertou && !potente) continue
        const valor = rolarDano(s, reforcar(e.dano, m, mais), critico)
        ferir(s, alvo, [{ valor: acertou ? valor : Math.floor(valor / 2), tipo: e.tipo }], critico)
        if (acertou && e.deixa && !alvo.morto) marcar(s, alvo, assinar(e.deixa, eu))
      }
      return
    }
    case 'certeiro': {
      const somas = new Map<Combatente, number>()
      for (let i = 0; i < e.dardos + mais; i++) {
        const alvo = alvos[i % alvos.length]!
        somas.set(alvo, (somas.get(alvo) ?? 0) + rolarDano(s, e.dano))
      }
      for (const [alvo, valor] of somas) ferir(s, alvo, [{ valor, tipo: e.tipo }])
      return
    }
    case 'resistir': {
      const cd = e.cd ?? eu.conjuracao?.cd ?? 10
      const quem = e.area ? atingidos(s, eu, e, a.ponto!) : alvos
      if (!quem.length) return diz(s, { t: 'acao', autor: eu.id, texto: 'Ninguém foi atingido.' })
      const valor = e.dano ? rolarDano(s, reforcar(e.dano, m, mais)) : 0
      for (const alvo of quem) {
        const passou = resistir(s, alvo, e.atributo, cd, e.contra)
        if (e.dano && (!passou || e.metade || potente)) ferir(s, alvo, [{ valor: passou ? Math.floor(valor / 2) : valor, tipo: e.tipo! }])
        if (passou || alvo.morto) continue
        if (e.empurra) empurrar(s, eu, alvo, e.empurra)
        if (e.condicao) {
          const marca = assinar(e.condicao, eu, m.concentracao)
          if (e.contra === 'sono') marca.repete = { atributo: e.atributo, cd, vira: 'inconsciente' }
          marcar(s, alvo, marca)
        }
      }
      return
    }
    case 'cura': {
      const bonus = eu.habilidades.includes('discipulo-da-vida') ? 2 + a.circulo : 0
      return sarar(s, alvos[0]!, rolarDano(s, reforcar(e.dados, m, mais)) + eu.conjuracao!.mod + bonus)
    }
    case 'protege':
      for (const alvo of alvos) {
        const jaTinha = tem(alvo, e.marca)
        marcar(s, alvo, { id: e.marca, de: eu.id, ...(m.concentracao && { concentracao: true }) })
        if (e.marca === 'auxilio' && !jaTinha) {
          alvo.pvMax += 5
          sarar(s, alvo, 5)
        }
      }
      return
    case 'arma-espiritual':
      marcar(s, eu, { id: 'arma-espiritual', de: eu.id, concentracao: true })
      return golpeDaArmaEspiritual(s, eu, alvos[0]!, e.dano)
    case 'historia':
      return diz(s, { t: 'acao', autor: eu.id, texto: 'O mestre conta o que acontece.' })
  }
}

export function lancarMagia(s: Cena, eu: Combatente, a: Pedido) {
  const m = magia(a.magia)
  if (!m || !eu.magias.includes(a.magia)) throw new Recusa(`${eu.nome} não conhece essa magia.`)
  if (m.circulo && a.circulo < m.circulo) throw new Recusa(`Essa magia precisa de um espaço de ${m.circulo}º círculo ou maior.`)
  const circulo = m.circulo ? a.circulo : 0
  if (circulo && eu.espacos[circulo - 1]! < 1) throw new Recusa(`${eu.nome} não tem mais espaços de ${circulo}º círculo.`)
  if (circulo && s.c.turno.espacoGasto) throw new Recusa('Só dá para gastar um espaço de magia por turno.')
  if (a.magia in eu.usos && eu.usos[a.magia]! < 1) throw new Recusa(`${eu.nome} ainda não pode usar ${m.nome} de novo.`)

  const pedido = { ...a, circulo }
  const emArea = m.efeito.t === 'resistir' && m.efeito.area
  const alvos = emArea || m.efeito.t === 'historia' ? [] : escolherAlvos(s, eu, m, pedido, m.acima === 'alvo' ? circulo - m.circulo : 0)
  if (emArea) {
    if (!a.ponto) throw new Recusa('Escolha para onde lançar.')
    if (emArea.forma === 'esfera') {
      if (distancia(eu, a.ponto) > m.alcance) throw new Recusa('Esse lugar está fora do alcance.')
      if (!ve(s.mapa, eu, a.ponto)) throw new Recusa('Há algo no caminho: não dá para ver esse lugar.')
    } else if (distancia(eu, a.ponto) === 0) throw new Recusa('Escolha para onde lançar.')
  }

  // Daqui para baixo a magia acontece: só agora se gasta.
  ;(m.tempo === 'bonus' ? gastarBonus : gastarAcao)(s)
  if (circulo) {
    eu.espacos[circulo - 1]!--
    s.c.turno.espacoGasto = true
  }
  if (a.magia in eu.usos) eu.usos[a.magia]!--
  diz(s, { t: 'acao', autor: eu.id, texto: `${eu.nome} lança ${m.nome}.` })
  if (m.concentracao) {
    pararConcentracao(s, eu, true)
    eu.concentracao = a.magia
  }
  // Magia contra alguém revela quem está escondido. No ataque isso acontece depois da rolagem, que ainda ganha a vantagem.
  if (m.efeito.t === 'resistir' || m.efeito.t === 'certeiro') desmarcar(s, eu, (x) => x.id === 'escondido', true)
  aplicar(s, eu, m, pedido, alvos)
}
