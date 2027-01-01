import type { Monstro } from '../conteudo/monstros'
import type { Acao, Combate, Combatente, Mapa, Ponto, Resultado, Traco, Turno } from './combate-tipos'
import { concordar } from './concordancia'
import { rolarD20, sortear as sorteioReal, type Sorteio } from './dados'
import { caminhos, chaveDoPonto, distancia, metros, ocupa, ve } from './espaco'
import { calcularFicha } from './ficha'
import { gastarAcao, gastarBonus } from './gastos'
import { lancarMagia } from './magia'
import { usarHabilidade } from './poderes'
import {
  amigoColado, d20De, desmarcar, diz, doTurno, estabilizar, ferir, indefeso, marcar, morreu, Recusa, resistir, rolarAcerto, rolarDano, sarar, tem, testarMorte,
  type Cena,
} from './motor'
import { contar, modificador } from './testes'
import { ATRIBUTOS, type Personagem, type PorAtributo } from './tipos'

const TRACOS_DE_HEROI: Record<string, Traco> = { 'nao-dorme': 'nao-dorme', sorte: 'sorte', coragem: 'coragem', 'resistencia-ana': 'resistencia-ana' }

export function combatenteDoHeroi(id: string, p: Personagem, { x, y }: Ponto): Combatente {
  const f = calcularFicha(p)
  return {
    id, figura: { de: 'heroi', classe: p.classe, visual: p.visual }, nome: p.nome, trata: p.trata, lado: 'herois', tipo: 'humanoide', x, y,
    pv: p.pv, pvMax: f.pvMax, morto: false,
    ...(p.pv === 0 && { morte: { sucessos: 0, falhas: 0, estavel: true } }),
    ca: f.ca, nivel: p.nivel, modificadores: f.modificadores, salvaguardas: f.salvaguardas,
    furtividade: f.pericias.furtividade, medicina: f.pericias.medicina, iniciativa: f.iniciativa, deslocamento: f.deslocamento,
    ataques: f.ataques, ataquesPorAcao: 1,
    critico: f.habilidades.includes('critico-aprimorado') ? 19 : 20,
    ...(f.habilidades.includes('ataque-furtivo') && { furtivo: p.nivel >= 3 ? '2d6' : '1d6' }),
    ...(f.conjuracao && { conjuracao: f.conjuracao }),
    magias: f.magias, espacos: [...p.espacos], habilidades: f.habilidades, usos: { ...p.usos },
    tracos: f.habilidades.flatMap((h) => TRACOS_DE_HEROI[h] ?? []),
    resiste: f.habilidades.includes('resistencia-ana') ? ['veneno'] : [], imune: [], vulneravel: [], imuneACondicao: [],
    marcas: p.pv === 0 ? [{ id: 'inconsciente' }, { id: 'caido' }] : [],
    pocoes: p.pocoes,
  }
}

export function combatenteDoMonstro(id: string, m: Monstro, { x, y }: Ponto, nome = m.nome): Combatente {
  const mod = Object.fromEntries(ATRIBUTOS.map((a) => [a, modificador(m.atributos[a])])) as PorAtributo
  const salvaguardas = { ...mod }
  for (const a of m.treino ?? []) salvaguardas[a] += 2
  return {
    id, figura: { de: 'monstro', id: m.id }, nome, trata: m.trata ?? 'ele', lado: 'monstros', tipo: m.tipo, x, y,
    pv: m.pv, pvMax: m.pv, morto: false, ca: m.ca, nivel: 1, modificadores: mod, salvaguardas,
    furtividade: m.furtividade ?? mod.des, medicina: mod.sab, iniciativa: mod.des, deslocamento: m.deslocamento,
    ataques: m.ataques, ataquesPorAcao: m.ataquesPorAcao ?? 1, critico: 20,
    magias: m.magias ?? [], espacos: [0, 0], habilidades: [], usos: { ...m.usos }, tracos: m.tracos ?? [],
    resiste: m.resiste ?? [], imune: m.imune ?? [], vulneravel: m.vulneravel ?? [], imuneACondicao: m.imuneACondicao ?? [],
    marcas: [], pocoes: 0,
  }
}

export const novoTurno = (c: Combatente): Turno => ({
  acao: true, bonus: true, andou: false, ataques: 0, furtivo: true, espacoGasto: false,
  movimento: tem(c, 'contido', 'paralisado', 'inconsciente') ? 0 : Math.max(0, c.deslocamento - (tem(c, 'lento') ? 2 : 0)),
  devendoTeste: !!c.morte && !c.morte.estavel,
})

export function iniciarCombate(quem: Combatente[], sortear: Sorteio = sorteioReal): Combate {
  const rolados = quem.map((c) => ({ c, total: rolarD20('normal', sortear).valor + c.iniciativa }))
  rolados.sort((a, b) => b.total - a.total || b.c.iniciativa - a.c.iniciativa || a.c.lado.localeCompare(b.c.lado))
  const ordem = rolados.map(({ c }) => c.id)
  const combatentes = Object.fromEntries(quem.map((c) => [c.id, structuredClone(c)]))
  return { rodada: 1, vez: 0, ordem, combatentes, turno: novoTurno(combatentes[ordem[0]!]!) }
}

// ---------- Conferências ----------

const buscar = (s: Cena, id: string) => {
  const c = s.c.combatentes[id]
  if (!c || c.oculto) throw new Recusa('Esse alvo não está na luta.')
  return c
}

function gastarAcaoOuBonus(s: Cena, eu: Combatente, bonus?: boolean) {
  if (!bonus) return gastarAcao(s)
  if (!eu.habilidades.includes('acao-ardilosa')) throw new Recusa(`${eu.nome} ainda não tem Ação ardilosa.`)
  gastarBonus(s)
}

function exigirToque(eu: Combatente, alvo: Combatente) {
  if (distancia(eu, alvo) > 1) throw new Recusa(`${alvo.nome} está longe demais: chegue perto.`)
}

// ---------- Ações ----------

function mover(s: Cena, eu: Combatente, para: Ponto) {
  if (tem(eu, 'caido')) throw new Recusa(`${eu.nome} está no chão: levante-se primeiro.`)
  if (tem(eu, 'contido')) throw new Recusa(concordar(`${eu.nome} está pres{o} e não consegue andar.`, eu.trata))
  if (Object.values(s.c.combatentes).some((o) => o.id !== eu.id && ocupa(o) && o.x === para.x && o.y === para.y)) throw new Recusa('Esse lugar está ocupado.')
  const custo = caminhos(s.c, eu.id, s.mapa).get(chaveDoPonto(para.x, para.y))
  if (custo === undefined) throw new Recusa('Não há caminho até lá.')
  if (custo > s.c.turno.movimento) throw new Recusa(`Longe demais: só restam ${metros(s.c.turno.movimento)} de movimento.`)
  eu.x = para.x
  eu.y = para.y
  s.c.turno.movimento -= custo
  s.c.turno.andou ||= custo > 0
}

function atacar(s: Cena, eu: Combatente, idDoAlvo: string, idDoAtaque: string) {
  const a = eu.ataques.find((x) => x.id === idDoAtaque)
  if (!a) throw new Recusa(`${eu.nome} não tem esse ataque.`)
  const alvo = buscar(s, idDoAlvo)
  if (alvo.id === eu.id) throw new Recusa('Escolha outro alvo.')
  if (alvo.morto) throw new Recusa(morreu(alvo))
  if (distancia(eu, alvo) > (a.longo ?? a.alcance)) throw new Recusa(`${alvo.nome} está fora do alcance.`)
  if (!ve(s.mapa, eu, alvo)) throw new Recusa(`Há algo no caminho: não dá para ver ${alvo.nome}.`)
  if (s.c.turno.ataques > 0) s.c.turno.ataques--
  else {
    gastarAcao(s)
    s.c.turno.ataques = eu.ataquesPorAcao - 1
  }

  const { acertou, critico, vantagem } = rolarAcerto(s, eu, alvo, a)
  if (!acertou) return
  let valor = rolarDano(s, a.dano, critico)
  const podeFurtivo = eu.furtivo && a.sutil && s.c.turno.furtivo && (vantagem === 'vantagem' || (vantagem === 'normal' && amigoColado(s.c, eu, alvo)))
  if (podeFurtivo) {
    valor += rolarDano(s, eu.furtivo!, critico)
    s.c.turno.furtivo = false
    diz(s, { t: 'acao', autor: eu.id, texto: 'Ataque furtivo!' })
  }
  const partes = [{ valor, tipo: a.tipo }]
  if (a.extra) partes.push({ valor: rolarDano(s, a.extra.dano, critico), tipo: a.extra.tipo })
  ferir(s, alvo, partes, critico)
  if (alvo.morto || alvo.pv === 0) return
  if (a.aoAcertar === 'derruba' && !tem(alvo, 'caido')) marcar(s, alvo, { id: 'caido', de: eu.id })
  // A garra não afeta elfos nem mortos-vivos: os mesmos que não dormem.
  if (a.aoAcertar === 'paralisa' && !alvo.tracos.includes('nao-dorme') && !resistir(s, alvo, 'con', 10)) {
    marcar(s, alvo, { id: 'paralisado', de: eu.id, prazo: { quem: alvo.id, momento: 'fim', faltam: 1 } })
  }
}

function esconder(s: Cena, eu: Combatente, bonus?: boolean) {
  if (Object.values(s.c.combatentes).some((o) => o.lado !== eu.lado && !indefeso(o) && distancia(o, eu) <= 1)) {
    throw new Recusa('Há um inimigo perto demais para se esconder.')
  }
  gastarAcaoOuBonus(s, eu, bonus)
  const { valor, dados } = d20De(s, eu, 'normal')
  const passou = valor + eu.furtividade >= 15
  diz(s, { t: 'teste', alvo: eu.id, d20: dados, acertou: passou, texto: `${eu.nome} tenta se esconder: ${contar(valor, eu.furtividade)}, ${passou ? 'conseguiu' : 'falhou'}.` })
  if (passou) marcar(s, eu, { id: 'escondido', de: eu.id })
}

function levantar(s: Cena, eu: Combatente) {
  if (!tem(eu, 'caido')) throw new Recusa(`${eu.nome} já está de pé.`)
  const custo = Math.floor(eu.deslocamento / 2)
  if (s.c.turno.movimento < custo) throw new Recusa('Falta movimento para se levantar.')
  s.c.turno.movimento -= custo
  desmarcar(s, eu, (m) => m.id === 'caido')
}

function beberPocao(s: Cena, eu: Combatente, idDoAlvo: string) {
  const alvo = buscar(s, idDoAlvo)
  if (eu.pocoes < 1) throw new Recusa(`${eu.nome} não tem mais poções.`)
  exigirToque(eu, alvo)
  if (alvo.morto) throw new Recusa(morreu(alvo))
  gastarBonus(s)
  eu.pocoes--
  diz(s, { t: 'acao', autor: eu.id, alvo: alvo.id, texto: eu === alvo ? `${eu.nome} bebe uma poção de cura.` : `${eu.nome} dá uma poção de cura para ${alvo.nome}.` })
  sarar(s, alvo, rolarDano(s, '2d4+2'))
}

function socorrer(s: Cena, eu: Combatente, idDoAlvo: string) {
  const alvo = buscar(s, idDoAlvo)
  if (!alvo.morte || alvo.morte.estavel) throw new Recusa(`${alvo.nome} não está morrendo.`)
  exigirToque(eu, alvo)
  gastarAcao(s)
  const { valor, dados } = d20De(s, eu, 'normal')
  const passou = valor + eu.medicina >= 10
  diz(s, { t: 'teste', alvo: eu.id, d20: dados, acertou: passou, texto: `${eu.nome} socorre ${alvo.nome}: ${contar(valor, eu.medicina)}, ${passou ? 'conseguiu' : 'falhou'}.` })
  if (passou) estabilizar(s, alvo)
}

// ---------- Passagem de turno ----------

function vencerPrazos(s: Cena, quem: string, momento: 'inicio' | 'fim') {
  for (const o of Object.values(s.c.combatentes)) {
    for (const m of o.marcas) if (m.prazo?.quem === quem && m.prazo.momento === momento) m.prazo.faltam--
    desmarcar(s, o, (m) => !!m.prazo && m.prazo.faltam <= 0)
  }
}

function passar(s: Cena, eu: Combatente) {
  if (s.c.turno.devendoTeste && !eu.morto) testarMorte(s, eu)
  for (const m of [...eu.marcas]) {
    if (!m.repete || eu.morto) continue
    const passou = resistir(s, eu, m.repete.atributo, m.repete.cd)
    if (passou || m.repete.vira) desmarcar(s, eu, (x) => x === m, !passou)
    if (!passou && m.repete.vira) {
      marcar(s, eu, { ...m, id: m.repete.vira, repete: undefined })
      if (m.repete.vira === 'inconsciente') marcar(s, eu, { id: 'caido' })
    }
  }
  vencerPrazos(s, eu.id, 'fim')
  conferirFim(s)
  if (s.c.fim) return

  do {
    s.c.vez = (s.c.vez + 1) % s.c.ordem.length
    if (s.c.vez === 0) s.c.rodada++
  } while (doTurno(s).morto || doTurno(s).oculto || doTurno(s).morte?.estavel)

  const prox = doTurno(s)
  vencerPrazos(s, prox.id, 'inicio')
  s.c.turno = novoTurno(prox)
  if (prox.usos.teia === 0 && s.sortear(6) >= 5) prox.usos.teia = 1 // a aranha refaz a teia
  diz(s, { t: 'turno', autor: prox.id, texto: `Vez de ${prox.nome}.` })
}

export function conferirFim(s: Cena) {
  if (s.c.fim) return
  const todos = Object.values(s.c.combatentes)
  const dePe = (lado: Combatente['lado']) => todos.some((c) => c.lado === lado && !c.morto && c.pv > 0)
  const existe = (lado: Combatente['lado']) => todos.some((c) => c.lado === lado)
  if (existe('monstros') && !dePe('monstros')) s.c.fim = 'herois'
  else if (existe('herois') && !dePe('herois')) s.c.fim = 'monstros'
  if (s.c.fim) diz(s, { t: 'fim', texto: s.c.fim === 'herois' ? 'Vitória! A luta acabou.' : 'Todos os heróis caíram.' })
}

/**
 * Faz uma ação de quem está na vez. Não altera o combate recebido: devolve o novo, com o que
 * aconteceu, ou o motivo de não poder, pronto para mostrar na tela.
 */
export function executar(combate: Combate, acao: Acao, mapa: Mapa, sortear: Sorteio = sorteioReal): Resultado {
  const s: Cena = { c: structuredClone(combate), ev: [], mapa, sortear }
  try {
    if (s.c.fim) throw new Recusa('A luta já acabou.')
    const eu = buscar(s, acao.autor)
    if (doTurno(s) !== eu) throw new Recusa(`Ainda não é a vez de ${eu.nome}.`)
    // Quem está só atordoado não age, mas ainda anda: é assim que o morto-vivo espantado foge.
    const sePode = acao.t === 'passar' || acao.t === 'morte' || (acao.t === 'mover' && !tem(eu, 'paralisado', 'inconsciente') && eu.pv > 0)
    if (!sePode && indefeso(eu)) throw new Recusa(`${eu.nome} não consegue agir agora.`)

    switch (acao.t) {
      case 'mover': mover(s, eu, acao.para); break
      case 'atacar': atacar(s, eu, acao.alvo, acao.ataque); break
      case 'magia': lancarMagia(s, eu, acao); break
      case 'habilidade': usarHabilidade(s, eu, acao); break
      case 'correr':
        gastarAcaoOuBonus(s, eu, acao.bonus)
        s.c.turno.movimento += tem(eu, 'contido') ? 0 : eu.deslocamento
        diz(s, { t: 'acao', autor: eu.id, texto: `${eu.nome} corre.` })
        break
      case 'esquivar':
        gastarAcao(s)
        marcar(s, eu, { id: 'esquiva', de: eu.id, prazo: { quem: eu.id, momento: 'inicio', faltam: 1 } })
        diz(s, { t: 'acao', autor: eu.id, texto: `${eu.nome} se concentra em desviar dos golpes.` })
        break
      case 'esconder': esconder(s, eu, acao.bonus); break
      case 'levantar': levantar(s, eu); break
      case 'pocao': beberPocao(s, eu, acao.alvo); break
      case 'estabilizar': socorrer(s, eu, acao.alvo); break
      case 'morte': testarMorte(s, eu); break
      case 'passar': passar(s, eu); break
      default: throw new Recusa('Essa ação não existe.')
    }
    conferirFim(s)
    return { ok: true, combate: s.c, eventos: s.ev }
  } catch (e) {
    if (e instanceof Recusa) return { ok: false, motivo: e.message }
    throw e
  }
}
