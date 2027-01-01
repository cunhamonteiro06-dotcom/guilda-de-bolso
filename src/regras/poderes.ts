import { HABILIDADES, habilidade } from '../conteudo/habilidades'
import { MAGIAS } from '../conteudo/magias'
import type { Acao, Combatente } from './combate-tipos'
import { distancia, ve } from './espaco'
import { gastarAcao, gastarBonus } from './gastos'
import { golpeDaArmaEspiritual } from './magia'
import { diz, ferir, marcar, Recusa, resistir, rolarDano, sarar, tem, type Cena } from './motor'

type Pedido = Extract<Acao, { t: 'habilidade' }>
const ALCANCE_DIVINO = 6

function umAlvo(s: Cena, eu: Combatente, a: Pedido, alcance: number): Combatente {
  const alvo = s.c.combatentes[a.alvos?.[0] ?? '']
  if (!alvo) throw new Recusa('Escolha um alvo.')
  if (distancia(eu, alvo) > alcance) throw new Recusa(`${alvo.nome} está fora do alcance.`)
  if (!ve(s.mapa, eu, alvo)) throw new Recusa(`Há algo no caminho: não dá para ver ${alvo.nome}.`)
  if (alvo.morto) throw new Recusa(`${alvo.nome} ${alvo.lado === 'herois' ? 'está morto' : 'já foi derrotado'}.`)
  return alvo
}

function canalizar(s: Cena, eu: Combatente, a: Pedido, gastar: () => void) {
  const { mod, cd } = eu.conjuracao!
  if (a.opcao === 'espantar') {
    const mortos = Object.values(s.c.combatentes).filter(
      (o) => o.lado !== eu.lado && !o.morto && o.tipo === 'morto-vivo' && distancia(eu, o) <= ALCANCE_DIVINO && ve(s.mapa, eu, o),
    )
    if (!mortos.length) throw new Recusa('Não há mortos-vivos por perto.')
    gastar()
    for (const o of mortos) {
      if (resistir(s, o, 'sab', cd, 'medo')) continue
      marcar(s, o, { id: 'amedrontado', de: eu.id, saiComDano: true })
      marcar(s, o, { id: 'incapacitado', de: eu.id, saiComDano: true })
    }
    return
  }
  if (a.opcao !== 'curar' && a.opcao !== 'ferir') throw new Recusa('Escolha curar, ferir ou espantar.')
  const alvo = umAlvo(s, eu, a, ALCANCE_DIVINO)
  gastar()
  const valor = rolarDano(s, '1d8') + mod
  if (a.opcao === 'curar') return sarar(s, alvo, valor)
  ferir(s, alvo, [{ valor: resistir(s, alvo, 'con', cd) ? Math.floor(valor / 2) : valor, tipo: 'radiante' }])
}

export function usarHabilidade(s: Cena, eu: Combatente, a: Pedido) {
  // A arma já conjurada não gasta espaço nem uso, só a ação bônus.
  if (a.habilidade === 'arma-espiritual') {
    if (!tem(eu, 'arma-espiritual')) throw new Recusa('Lance a Arma espiritual primeiro.')
    const alvo = umAlvo(s, eu, a, MAGIAS['arma-espiritual'].alcance)
    gastarBonus(s)
    return golpeDaArmaEspiritual(s, eu, alvo, MAGIAS['arma-espiritual'].efeito.dano)
  }

  if (!(a.habilidade in HABILIDADES) || !eu.habilidades.includes(a.habilidade)) throw new Recusa(`${eu.nome} não tem essa habilidade.`)
  const h = habilidade(a.habilidade)
  if (h.usos && (eu.usos[a.habilidade] ?? 0) < 1) throw new Recusa(`${h.nome} só volta depois de um descanso.`)
  const gastar = () => {
    if (h.tempo === 'acao') gastarAcao(s)
    if (h.tempo === 'bonus') gastarBonus(s)
    if (h.usos) eu.usos[a.habilidade]!--
    diz(s, { t: 'acao', autor: eu.id, texto: `${eu.nome} usa ${h.nome}.` })
  }

  switch (a.habilidade) {
    case 'retomar-o-folego':
      gastar()
      return sarar(s, eu, rolarDano(s, '1d10') + eu.nivel)
    case 'surto-de-acao':
      if (s.c.turno.acao) throw new Recusa('Use sua ação primeiro: o surto dá uma segunda.')
      gastar()
      s.c.turno.acao = true
      return
    case 'mira-firme':
      if (s.c.turno.andou) throw new Recusa('Mira firme só funciona antes de andar.')
      gastar()
      s.c.turno.movimento = 0
      return marcar(s, eu, { id: 'mira', de: eu.id, prazo: { quem: eu.id, momento: 'fim', faltam: 1 } })
    case 'inspiracao':
      gastar()
      return marcar(s, eu, { id: 'inspirado', de: eu.id })
    case 'canalizar-divindade':
      return canalizar(s, eu, a, gastar)
    default:
      throw new Recusa(`${h.nome} funciona sozinha: não precisa usar.`)
  }
}
