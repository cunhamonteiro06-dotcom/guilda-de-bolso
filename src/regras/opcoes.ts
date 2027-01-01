import { habilidade } from '../conteudo/habilidades'
import { magia, type Magia } from '../conteudo/magias'
import { executar } from './combate'
import type { Acao, Combate, Combatente, Mapa } from './combate-tipos'
import { somarVantagens, type Vantagem } from './dados'
import { distancia, metros } from './espaco'
import { motivosDoAtaque } from './motor'
import type { Ataque } from './tipos'

/** Um botão que a pessoa pode apertar no turno dela. */
export interface Opcao {
  nome: string
  detalhe: string
  acao: Acao
  vantagem?: Vantagem
  /** O que ajuda e o que atrapalha o ataque. */
  motivos?: string[]
  /** Por que não dá agora. */
  impedimento?: string
}

/** Pergunta às próprias regras se a ação vale. O dado não importa: o que se joga fora é o resultado. */
function conferir(c: Combate, mapa: Mapa, o: Opcao): Opcao {
  const r = executar(c, o.acao, mapa, () => 1)
  return r.ok ? o : { ...o, impedimento: r.motivo }
}

const tempoDe = (m: Magia) => (m.tempo === 'bonus' ? 'ação bônus' : 'ação')
const circuloPara = (eu: Combatente, m: Magia): 0 | 1 | 2 =>
  m.circulo === 0 ? 0 : m.circulo === 1 && eu.espacos[0] < 1 && eu.espacos[1] > 0 ? 2 : m.circulo

function atacarCom(c: Combate, eu: Combatente, alvo: Combatente, a: Ataque): Opcao {
  const m = motivosDoAtaque(c, eu, alvo, a)
  return {
    nome: a.nome,
    detalhe: `+${a.bonus} para acertar, ${a.dano} de dano`.replace('+-', '−'),
    acao: { t: 'atacar', autor: eu.id, alvo: alvo.id, ataque: a.id },
    vantagem: somarVantagens(...m.map((x) => x.v)),
    motivos: m.map((x) => x.motivo),
  }
}

/** Tudo que dá para fazer com quem foi tocado. */
export function opcoesContra(c: Combate, mapa: Mapa, autor: string, idDoAlvo: string): Opcao[] {
  const eu = c.combatentes[autor]!
  const alvo = c.combatentes[idDoAlvo]!
  const inimigo = alvo.lado !== eu.lado
  const l: Opcao[] = []
  if (inimigo) l.push(...[...eu.ataques].sort((a, b) => Number(!!a.distancia) - Number(!!b.distancia)).map((a) => atacarCom(c, eu, alvo, a)))

  for (const id of eu.magias) {
    const m = magia(id)
    if (!m || m.efeito.t === 'historia' || (m.efeito.t === 'resistir' && m.efeito.area)) continue
    if (inimigo !== !(m.efeito.t === 'cura' || m.efeito.t === 'protege')) continue
    l.push({ nome: m.nome, detalhe: `${m.resumo} (${tempoDe(m)})`, acao: { t: 'magia', autor, magia: id, circulo: circuloPara(eu, m), alvos: [alvo.id] } })
  }
  if (inimigo && eu.marcas.some((m) => m.id === 'arma-espiritual')) {
    l.push({ nome: 'Golpe da arma espiritual', detalhe: 'A arma de luz ataca (ação bônus)', acao: { t: 'habilidade', autor, habilidade: 'arma-espiritual', alvos: [alvo.id] } })
  }
  if (eu.habilidades.includes('canalizar-divindade')) {
    const opcao = inimigo ? 'ferir' : 'curar'
    l.push({ nome: `Canalizar: ${opcao}`, detalhe: `1d8 + Sabedoria de ${inimigo ? 'dano de luz' : 'cura'} (ação)`, acao: { t: 'habilidade', autor, habilidade: 'canalizar-divindade', opcao, alvos: [alvo.id] } })
  }
  if (!inimigo) {
    if (eu.pocoes > 0) l.push({ nome: 'Poção de cura', detalhe: 'Recupera 2d4 + 2 (ação bônus)', acao: { t: 'pocao', autor, alvo: alvo.id } })
    if (alvo.morte && !alvo.morte.estavel) l.push({ nome: 'Estabilizar', detalhe: 'Medicina, dificuldade 10 (ação)', acao: { t: 'estabilizar', autor, alvo: alvo.id } })
  }
  return l.map((o) => conferir(c, mapa, o))
}

/** O que se faz sem escolher alvo. Só entra o que dá agora. */
export function opcoesGerais(c: Combate, mapa: Mapa, autor: string): Opcao[] {
  const eu = c.combatentes[autor]!
  const ardiloso = eu.habilidades.includes('acao-ardilosa')
  const l: Opcao[] = []
  if (eu.marcas.some((m) => m.id === 'caido')) l.push({ nome: 'Levantar-se', detalhe: 'Gasta metade do movimento', acao: { t: 'levantar', autor } })
  for (const bonus of ardiloso ? [true, false] : [false]) {
    l.push({ nome: bonus ? 'Correr (ação bônus)' : 'Correr', detalhe: `Anda mais ${metros(eu.deslocamento)}`, acao: { t: 'correr', autor, ...(bonus && { bonus }) } })
  }
  l.push({ nome: 'Esquivar', detalhe: 'Até seu próximo turno, é mais difícil acertar você', acao: { t: 'esquivar', autor } })
  for (const bonus of ardiloso ? [true, false] : [false]) {
    l.push({ nome: bonus ? 'Esconder-se (ação bônus)' : 'Esconder-se', detalhe: 'Furtividade, dificuldade 15. Seu próximo ataque tem vantagem', acao: { t: 'esconder', autor, ...(bonus && { bonus }) } })
  }
  for (const id of eu.habilidades) {
    const h = habilidade(id)
    if (id === 'canalizar-divindade') l.push({ nome: 'Canalizar: espantar mortos-vivos', detalhe: 'Os que estiverem a 9 m fogem com medo (ação)', acao: { t: 'habilidade', autor, habilidade: id, opcao: 'espantar' } })
    else if (h.tempo === 'bonus' || h.tempo === 'livre') l.push({ nome: h.nome, detalhe: h.resumo, acao: { t: 'habilidade', autor, habilidade: id } })
  }
  return l.map((o) => conferir(c, mapa, o)).filter((o) => !o.impedimento)
}

export interface MagiaDeMira {
  id: string
  nome: string
  resumo: string
  mira: 'lugar' | 'alvos'
  /** Alvos no círculo mais baixo. Cada círculo acima soma um. */
  max: number
  /** Círculos com espaço disponível. */
  circulos: (1 | 2)[]
  daBonus: boolean
}

/** Magias que pedem mira: uma área no mapa ou mais de um alvo. */
export function magiasDeMira(c: Combate, autor: string): MagiaDeMira[] {
  const eu = c.combatentes[autor]!
  return eu.magias.flatMap((id): MagiaDeMira[] => {
    const m = magia(id)
    if (!m || !m.circulo) return []
    const e = m.efeito
    const max = e.t === 'certeiro' ? e.dardos : e.t === 'ataque' ? e.raios ?? 1 : e.t === 'protege' ? e.alvos : 1
    const lugar = e.t === 'resistir' && !!e.area
    if (!lugar && max < 2) return []
    const circulos = ([1, 2] as const).filter((n) => n >= m.circulo && eu.espacos[n - 1]! > 0)
    return [{ id, nome: m.nome, resumo: m.resumo, mira: lugar ? 'lugar' : 'alvos', max, circulos, daBonus: m.tempo === 'bonus' }]
  })
}

/** A ação em uma frase, para a dica e para o botão do mestre. */
export function descrever(a: Acao, c: Combate): string {
  const eu = c.combatentes[a.autor]!
  const nome = (id?: string) => (id === eu.id ? 'si' : c.combatentes[id ?? '']?.nome ?? 'alguém')
  const em = (alvos?: string[]) => (alvos?.length ? ` em ${alvos.map(nome).join(', ')}` : '')
  switch (a.t) {
    case 'atacar': return `Atacar ${nome(a.alvo)} com ${eu.ataques.find((x) => x.id === a.ataque)?.nome ?? 'a arma'}`
    case 'mover': return `Andar ${metros(distancia(eu, a.para))}`
    case 'magia': return `Lançar ${magia(a.magia)?.nome ?? 'magia'}${em(a.alvos)}`
    case 'habilidade': return a.habilidade === 'arma-espiritual' ? `Atacar ${nome(a.alvos?.[0])} com a arma espiritual` : `Usar ${habilidade(a.habilidade).nome}${em(a.alvos)}`
    case 'pocao': return `Dar uma poção para ${nome(a.alvo)}`
    case 'estabilizar': return `Socorrer ${nome(a.alvo)}`
    case 'correr': return 'Correr'
    case 'esconder': return 'Esconder-se'
    case 'esquivar': return 'Esquivar'
    case 'levantar': return 'Levantar-se'
    case 'morte': return 'Lutar contra a morte'
    case 'passar': return 'Passar a vez'
  }
}
