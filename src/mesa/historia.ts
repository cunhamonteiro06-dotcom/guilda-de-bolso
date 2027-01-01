import { NOME_DO_ATRIBUTO, PERICIAS } from '../conteudo/pericias'
import type { Ficha } from '../regras/tipos'
import type { Jogador, Pedido, PersonagemDaMesa, Registro, Teste, Votacao, Voto } from './tipos'

/** Quem votou em quê, e quem está na frente (mais de um, se houver empate). */
export function apurar(v: Votacao, votos: Voto[]) {
  const contagem: Record<string, string[]> = Object.fromEntries(v.opcoes.map((o) => [o.id, []]))
  for (const { uid, votacao, opcao } of votos) if (votacao === v.id) contagem[opcao]?.push(uid)
  const total = Object.values(contagem).reduce((n, l) => n + l.length, 0)
  const maior = Math.max(...Object.values(contagem).map((l) => l.length))
  return { votos: contagem, total, naFrente: total ? v.opcoes.map((o) => o.id).filter((id) => contagem[id]!.length === maior) : [] }
}

/** "Lia, Rui": quem são essas pessoas, em ordem alfabética. */
export const nomesDe = (uids: string[], jogadores: Jogador[]) =>
  uids.map((u) => jogadores.find((j) => j.uid === u)?.nome ?? 'alguém').sort((a, b) => a.localeCompare(b)).join(', ')

export interface Resposta {
  heroi: PersonagemDaMesa
  rolagem: Registro | null
  /** Nulo enquanto não rolou, ou para quem não sabe a dificuldade. */
  passou: boolean | null
}

/** A situação de cada herói chamado. Vale a primeira rolagem de cada um. */
export function respostas(p: Pedido, registro: Registro[], grupo: PersonagemDaMesa[], cd: number | null): Resposta[] {
  return grupo.filter((h) => p.para.includes(h.id)).map((heroi) => {
    const rolagem = registro.findLast((r) => r.pedido === p.id && r.autor === heroi.dono) ?? null
    return { heroi, rolagem, passou: rolagem && cd !== null ? rolagem.valor! >= cd : null }
  })
}

export const bonusDoTeste = (f: Ficha, t: Teste) =>
  t.de === 'pericia' ? f.pericias[t.id] : t.de === 'atributo' ? f.modificadores[t.id] : f.salvaguardas[t.id]

export const nomeDoTeste = (t: Teste) =>
  t.de === 'pericia' ? PERICIAS[t.id].nome : t.de === 'atributo' ? NOME_DO_ATRIBUTO[t.id] : `Resistência de ${NOME_DO_ATRIBUTO[t.id]}`
