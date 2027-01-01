import { CLASSES, ESPACOS, ESPECIES } from '../conteudo/classes'
import { arma, armadura, ESCUDO } from '../conteudo/equipamento'
import { habilidade } from '../conteudo/habilidades'
import { PERICIAS } from '../conteudo/pericias'
import { modificador } from './testes'
import { ATRIBUTOS, type Ataque, type Ficha, type Pericia, type Personagem, type PorAtributo } from './tipos'

/** Bônus de treino. Só muda no nível 5, fora desta versão. */
export const TREINO = 2
const DESLOCAMENTO = 6

const comSinal = (dado: string, n: number) => (n ? `${dado}${n > 0 ? '+' : ''}${n}` : dado)

function calcularAtaques(p: Personagem, mod: PorAtributo): Ataque[] {
  return p.armas.flatMap((id): Ataque[] => {
    const a = arma(id)
    const m = a.tiro ? mod.des : a.acuidade ? Math.max(mod.for, mod.des) : mod.for
    const base = { id, nome: a.nome, bonus: m + TREINO, dano: comSinal(a.dano, m), tipo: a.tipo, sutil: !!(a.acuidade || a.tiro) }
    if (a.tiro) return [{ ...base, distancia: true, alcance: a.tiro[0], longo: a.tiro[1] }]
    const perto: Ataque = { ...base, alcance: 1 }
    if (!a.arremesso) return [perto]
    return [perto, { ...base, id: `${id}-arremesso`, nome: `${a.nome} (arremesso)`, distancia: true, alcance: a.arremesso[0], longo: a.arremesso[1] }]
  })
}

/** Tudo que se deduz do personagem. Não guarda nada: mudou o personagem, calcula de novo. */
export function calcularFicha(p: Personagem): Ficha {
  const classe = CLASSES[p.classe]
  const especie = ESPECIES[p.especie]
  const porAtributo = (f: (a: (typeof ATRIBUTOS)[number]) => number) =>
    Object.fromEntries(ATRIBUTOS.map((a) => [a, f(a)])) as PorAtributo
  const mod = porAtributo((a) => modificador(p.atributos[a]))
  const ateAqui = <T,>(listas: T[][]) => listas.slice(0, p.nivel).flat()
  const habilidades = [...ateAqui(classe.habilidades), ...especie.habilidades]

  const pericias = Object.fromEntries(
    (Object.keys(PERICIAS) as Pericia[]).map((id) => {
      const treino = p.especialidades.includes(id) ? TREINO * 2 : p.pericias.includes(id) ? TREINO : 0
      return [id, mod[PERICIAS[id].atributo] + treino]
    }),
  ) as Record<Pericia, number>

  const veste = p.armadura ? armadura(p.armadura) : null
  const des = Math.min(mod.des, veste?.maxDes ?? Infinity)
  const ca = (veste?.base ?? 10) + des + (p.escudo ? ESCUDO : 0) + (veste && habilidades.includes('estilo-defensivo') ? 1 : 0)

  const porNivel = classe.dadoDeVida / 2 + 1 + mod.con
  const pvMax = classe.dadoDeVida + mod.con + porNivel * (p.nivel - 1) + especie.pvPorNivel * p.nivel

  const usosMax: Record<string, number> = {}
  for (const id of habilidades) {
    const usos = habilidade(id).usos?.(p.nivel)
    if (usos) usosMax[id] = usos
  }

  return {
    modificadores: mod,
    salvaguardas: porAtributo((a) => mod[a] + (classe.salvaguardas.includes(a) ? TREINO : 0)),
    pericias,
    pvMax,
    ca,
    iniciativa: mod.des,
    deslocamento: DESLOCAMENTO,
    ataques: calcularAtaques(p, mod),
    ...(classe.conjura && {
      conjuracao: { atributo: classe.conjura, mod: mod[classe.conjura], cd: 8 + TREINO + mod[classe.conjura], ataque: TREINO + mod[classe.conjura] },
    }),
    espacosMax: classe.conjura ? [...ESPACOS[p.nivel]] : [0, 0],
    usosMax,
    magias: ateAqui(classe.magias),
    habilidades,
  }
}
