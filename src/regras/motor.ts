// As peças internas do combate. Mexem direto no rascunho que `executar` prepara.
import type { Combate, Combatente, Evento, Mapa, Marca } from './combate-tipos'
import { concordar } from './concordancia'
import { rolar, rolarD20, somarVantagens, type Sorteio, type Vantagem } from './dados'
import { distancia } from './espaco'
import { contar } from './testes'
import type { Ataque, Atributo, TipoDeDano } from './tipos'
import { NOME_DO_ATRIBUTO } from '../conteudo/pericias'

/** A ação não pode ser feita. A mensagem vai para a tela. */
export class Recusa extends Error {}

export interface Cena {
  c: Combate
  ev: Evento[]
  mapa: Mapa
  sortear: Sorteio
}

const NOME_DA_MARCA: Partial<Record<Marca['id'], [entra: string, sai: string]>> = {
  caido: ['está no chão', 'se levantou'],
  amedrontado: ['está com medo', 'perdeu o medo'],
  contido: ['está pres{o}', 'se soltou'],
  envenenado: ['está envenenad{o}', 'não está mais envenenad{o}'],
  paralisado: ['está paralisad{o}', 'voltou a se mexer'],
  incapacitado: ['está atordoad{o}', 'se recuperou'],
  inconsciente: ['está inconsciente', 'acordou'],
  escondido: ['se escondeu', 'foi vist{o}'],
}

/** Por que não dá para escolher quem já saiu da luta. */
export const morreu = (c: Combatente) => concordar(c.lado === 'herois' ? `${c.nome} está mort{o}.` : `${c.nome} já foi derrotad{o}.`, c.trata)

export const tem = (c: Combatente, ...ids: Marca['id'][]) => c.marcas.some((m) => ids.includes(m.id))
/** Não age nem ameaça ninguém agora. */
export const indefeso = (c: Combatente) => c.morto || !!c.oculto || c.pv === 0 || tem(c, 'paralisado', 'inconsciente', 'incapacitado')
export const doTurno = ({ c }: Cena) => c.combatentes[c.ordem[c.vez]!]!
export const diz = (s: Cena, e: Evento) => void s.ev.push(e)

export function marcar(s: Cena, alvo: Combatente, m: Marca) {
  if (alvo.morto || alvo.imuneACondicao.includes(m.id as never)) return
  alvo.marcas = [...alvo.marcas.filter((x) => x.id !== m.id), m]
  const nome = NOME_DA_MARCA[m.id]
  if (nome) diz(s, { t: 'marca', alvo: alvo.id, texto: `${alvo.nome} ${concordar(nome[0], alvo.trata)}.` })
  if (m.id === 'paralisado' || m.id === 'incapacitado' || m.id === 'inconsciente') pararConcentracao(s, alvo)
}

export function desmarcar(s: Cena, alvo: Combatente, sai: (m: Marca) => boolean, calado = false) {
  const saiu = alvo.marcas.filter(sai)
  if (!saiu.length) return
  alvo.marcas = alvo.marcas.filter((m) => !saiu.includes(m))
  for (const m of saiu) {
    if (m.id === 'auxilio') {
      alvo.pvMax -= 5
      alvo.pv = Math.min(alvo.pv, alvo.pvMax)
    }
    const nome = NOME_DA_MARCA[m.id]
    if (nome && !calado && !tem(alvo, m.id)) diz(s, { t: 'marca', alvo: alvo.id, texto: `${alvo.nome} ${concordar(nome[1], alvo.trata)}.` })
  }
}

/** Rola o d20 de alguém, com a Sorte do pequenino. */
export function d20De(s: Cena, quem: Combatente, v: Vantagem) {
  const sorte: Sorteio = (lados) => {
    const n = s.sortear(lados)
    return n === 1 && quem.tracos.includes('sorte') ? s.sortear(lados) : n
  }
  return rolarD20(v, sorte)
}

const bencao = (s: Cena, quem: Combatente) => (tem(quem, 'bencao') ? s.sortear(4) : 0)

/** Teste de resistência. Devolve se passou. */
export function resistir(s: Cena, quem: Combatente, atributo: Atributo, cd: number, contra?: 'medo' | 'veneno' | 'sono'): boolean {
  if (contra === 'sono' && quem.tracos.includes('nao-dorme')) return true
  if ((atributo === 'for' || atributo === 'des') && tem(quem, 'paralisado', 'inconsciente')) return false
  const v = somarVantagens(
    atributo === 'des' && tem(quem, 'contido') ? 'desvantagem' : 'normal',
    atributo === 'des' && tem(quem, 'esquiva') ? 'vantagem' : 'normal',
    tem(quem, 'inspirado') ? 'vantagem' : 'normal',
    contra === 'medo' && quem.tracos.includes('coragem') ? 'vantagem' : 'normal',
    contra === 'veneno' && quem.tracos.includes('resistencia-ana') ? 'vantagem' : 'normal',
  )
  const { valor, dados } = d20De(s, quem, v)
  const bonus = quem.salvaguardas[atributo] + bencao(s, quem)
  const passou = valor + bonus >= cd
  desmarcar(s, quem, (m) => m.id === 'inspirado', true)
  diz(s, { t: 'teste', alvo: quem.id, d20: dados, acertou: passou, texto: `${quem.nome} resiste com ${NOME_DO_ATRIBUTO[atributo]}: ${contar(valor, bonus)}, ${passou ? 'conseguiu' : 'falhou'}.` })
  return passou
}

/** Por que este ataque tem vantagem ou desvantagem. A tela mostra os motivos. */
export function motivosDoAtaque(c: Combate, autor: Combatente, alvo: Combatente, a: Pick<Ataque, 'distancia' | 'alcance'>): { v: Vantagem; motivo: string }[] {
  const l: { v: Vantagem; motivo: string }[] = []
  const boa = (motivo: string) => l.push({ v: 'vantagem', motivo })
  const ruim = (motivo: string) => l.push({ v: 'desvantagem', motivo })
  const d = distancia(autor, alvo)
  const inimigos = Object.values(c.combatentes).filter((o) => o.lado !== autor.lado && !indefeso(o))

  if (tem(autor, 'escondido')) boa('atacante escondido')
  if (tem(autor, 'mira')) boa('mira firme')
  if (tem(autor, 'inspirado')) boa('inspiração')
  if (tem(autor, 'caido')) ruim('atacante no chão')
  if (tem(autor, 'envenenado')) ruim('atacante envenenado')
  if (tem(autor, 'amedrontado')) ruim('atacante com medo')
  if (tem(autor, 'contido')) ruim('atacante preso')
  if (tem(alvo, 'guiado')) boa('alvo iluminado')
  if (tem(alvo, 'contido')) boa('alvo preso')
  if (tem(alvo, 'paralisado', 'inconsciente')) boa('alvo indefeso')
  if (tem(alvo, 'caido')) (d <= 1 ? boa : ruim)('alvo no chão')
  if (tem(alvo, 'escondido')) ruim('alvo escondido')
  if (tem(alvo, 'esquiva') && !indefeso(alvo)) ruim('alvo se esquivando')
  if (a.distancia && d > a.alcance) ruim('longe demais')
  if (a.distancia && inimigos.some((o) => distancia(o, autor) <= 1)) ruim('inimigo colado')
  if (autor.tracos.includes('tatica-de-bando') && amigoColado(c, autor, alvo)) boa('ataque em bando')
  return l
}

/** Algum aliado de quem ataca, em condições de lutar, está colado no alvo? */
export const amigoColado = (c: Combate, autor: Combatente, alvo: Combatente) =>
  Object.values(c.combatentes).some((o) => o.id !== autor.id && o.id !== alvo.id && o.lado === autor.lado && !indefeso(o) && distancia(o, alvo) <= 1)

export const armaduraDe = (c: Combatente) =>
  Math.max(c.ca, tem(c, 'armadura-arcana') ? 13 + c.modificadores.des : 0) + (tem(c, 'escudo-da-fe') ? 2 : 0)

/** Rola o acerto. O 20 sempre acerta e o 1 sempre erra. */
export function rolarAcerto(s: Cena, autor: Combatente, alvo: Combatente, a: Pick<Ataque, 'nome' | 'bonus' | 'distancia' | 'alcance'>) {
  const vantagem = somarVantagens(...motivosDoAtaque(s.c, autor, alvo, a).map((m) => m.v))
  const { valor, dados } = d20De(s, autor, vantagem)
  const bonus = a.bonus + bencao(s, autor)
  const acertou = valor !== 1 && (valor >= autor.critico || valor + bonus >= armaduraDe(alvo))
  const critico = acertou && (valor >= autor.critico || (distancia(autor, alvo) <= 1 && (alvo.pv === 0 || tem(alvo, 'paralisado', 'inconsciente'))))
  diz(s, {
    t: 'ataque', autor: autor.id, alvo: alvo.id, d20: dados, acertou, critico,
    texto: `${autor.nome} ataca ${alvo.nome} com ${a.nome}: ${contar(valor, bonus)}, ${critico ? 'crítico!' : acertou ? 'acertou!' : 'errou.'}`,
  })
  desmarcar(s, autor, (m) => m.id === 'escondido' || m.id === 'mira' || m.id === 'inspirado', true)
  desmarcar(s, alvo, (m) => m.id === 'guiado', true)
  return { acertou, critico, vantagem }
}

export function pararConcentracao(s: Cena, quem: Combatente, calado = false) {
  if (!quem.concentracao) return
  quem.concentracao = undefined
  for (const o of Object.values(s.c.combatentes)) desmarcar(s, o, (m) => !!m.concentracao && m.de === quem.id)
  if (!calado) diz(s, { t: 'marca', alvo: quem.id, texto: `${quem.nome} perdeu a concentração.` })
}

const NOME_DO_DANO: Record<TipoDeDano, string> = {
  cortante: 'cortante', perfurante: 'perfurante', contundente: 'de pancada', fogo: 'de fogo', frio: 'de frio', forca: 'de energia',
  necrotico: 'necrótico', radiante: 'de luz', trovao: 'de trovão', veneno: 'de veneno',
}

export function ferir(s: Cena, alvo: Combatente, partes: { valor: number; tipo: TipoDeDano }[], critico = false) {
  if (alvo.morto) return
  let total = 0
  for (const { valor, tipo } of partes) {
    let v = alvo.imune.includes(tipo) ? 0 : valor
    if (alvo.resiste.includes(tipo)) v = Math.floor(v / 2)
    if (alvo.vulneravel.includes(tipo)) v *= 2
    total += v
  }
  const tipos = [...new Set(partes.map((p) => NOME_DO_DANO[p.tipo]))].join(' e ')
  diz(s, { t: 'dano', alvo: alvo.id, valor: total, texto: total ? `${alvo.nome} sofre ${total} de dano ${tipos}.` : `${alvo.nome} não sofre dano.` })
  if (!total) return
  desmarcar(s, alvo, (m) => !!m.saiComDano)

  if (alvo.pv === 0) {
    if (total >= alvo.pvMax) return morrer(s, alvo)
    return falhar(s, alvo, critico ? 2 : 1)
  }
  const sobra = total - alvo.pv
  alvo.pv = Math.max(0, alvo.pv - total)
  if (alvo.pv > 0) {
    if (alvo.concentracao && !resistir(s, alvo, 'con', Math.max(10, Math.floor(total / 2)))) pararConcentracao(s, alvo)
    return
  }
  if (alvo.lado === 'monstros') {
    const salva = alvo.tracos.includes('fortitude-morta-viva') && !critico && !partes.some((p) => p.tipo === 'radiante')
    if (salva && resistir(s, alvo, 'con', 5 + total)) {
      alvo.pv = 1
      return diz(s, { t: 'marca', alvo: alvo.id, texto: `${alvo.nome} continua de pé!` })
    }
    return morrer(s, alvo)
  }
  if (sobra >= alvo.pvMax) return morrer(s, alvo)
  cair(s, alvo)
}

/** Herói com 0 de vida: inconsciente, no chão e lutando contra a morte. */
export function cair(s: Cena, alvo: Combatente) {
  pararConcentracao(s, alvo)
  alvo.pv = 0
  alvo.morte = { sucessos: 0, falhas: 0, estavel: false }
  alvo.marcas = [...alvo.marcas.filter((m) => m.id !== 'caido' && m.id !== 'escondido' && m.id !== 'esquiva'), { id: 'inconsciente' }, { id: 'caido' }]
  diz(s, { t: 'queda', alvo: alvo.id, texto: `${alvo.nome} caiu!` })
}

export function morrer(s: Cena, alvo: Combatente) {
  pararConcentracao(s, alvo)
  Object.assign(alvo, { pv: 0, morto: true, morte: undefined, marcas: [] })
  diz(s, { t: 'morte', alvo: alvo.id, texto: alvo.lado === 'herois' ? `${alvo.nome} morreu.` : concordar(`${alvo.nome} foi derrotad{o}.`, alvo.trata) })
}

function falhar(s: Cena, alvo: Combatente, n: number) {
  const m = (alvo.morte ??= { sucessos: 0, falhas: 0, estavel: false })
  m.estavel = false
  m.falhas += n
  if (m.falhas >= 3) return morrer(s, alvo)
  diz(s, { t: 'teste', alvo: alvo.id, texto: `${alvo.nome} está mais perto da morte: ${m.falhas} de 3 falhas.` })
}

export function sarar(s: Cena, alvo: Combatente, valor: number) {
  if (alvo.morto) throw new Recusa(morreu(alvo))
  const antes = alvo.pv
  alvo.pv = Math.min(alvo.pvMax, alvo.pv + valor)
  diz(s, { t: 'cura', alvo: alvo.id, valor: alvo.pv - antes, texto: `${alvo.nome} recupera ${alvo.pv - antes} de vida.` })
  if (antes === 0 && alvo.pv > 0) acordar(s, alvo)
}

function acordar(s: Cena, alvo: Combatente) {
  alvo.morte = undefined
  desmarcar(s, alvo, (m) => m.id === 'inconsciente')
}

export function testarMorte(s: Cena, quem: Combatente) {
  const m = quem.morte
  if (!m || m.estavel) throw new Recusa(`${quem.nome} não está morrendo.`)
  s.c.turno.devendoTeste = false
  const { valor, dados } = d20De(s, quem, 'normal')
  const passou = valor >= 10
  diz(s, { t: 'teste', alvo: quem.id, d20: dados, acertou: passou, texto: `${quem.nome} luta contra a morte: ${valor}, ${valor === 20 ? 'voltou!' : passou ? 'aguentou.' : 'piorou.'}` })
  if (valor === 20) {
    quem.pv = 1
    return acordar(s, quem)
  }
  if (!passou) return falhar(s, quem, valor === 1 ? 2 : 1)
  m.sucessos++
  if (m.sucessos >= 3) estabilizar(s, quem)
}

export function estabilizar(s: Cena, quem: Combatente) {
  quem.morte = { sucessos: 0, falhas: 0, estavel: true }
  diz(s, { t: 'teste', alvo: quem.id, texto: `${quem.nome} está estável, mas continua inconsciente.` })
}

export const rolarDano = (s: Cena, dano: string, critico = false) => rolar(dano, s.sortear, critico).total
