import { describe, expect, test } from 'vitest'
import { MAGIAS } from '../conteudo/magias'
import { CAMPO, comPv, heroi, inimigo, luta } from './ajuda'
import { executar } from './combate'
import type { Acao, Combate, Mapa } from './combate-tipos'
import { sorteioFixo } from './dados'

function faz(c: Combate, acao: Acao, rolagens: number[] = [], mapa: Mapa = CAMPO) {
  const r = executar(c, acao, mapa, sorteioFixo(rolagens))
  if (!r.ok) throw new Error(r.motivo)
  return r.combate
}
const motivo = (c: Combate, acao: Acao) => {
  const r = executar(c, acao, CAMPO, sorteioFixo([]))
  return r.ok ? 'aceitou' : r.motivo
}
const magia = (autor: string, id: string, circulo: 0 | 1 | 2, resto: { alvos?: string[]; ponto?: { x: number; y: number } } = {}): Acao => ({ t: 'magia', autor, magia: id, circulo, ...resto })
const usar = (autor: string, habilidade: string, resto: { opcao?: string; alvos?: string[] } = {}): Acao => ({ t: 'habilidade', autor, habilidade, ...resto })
const passar = (c: Combate, rolagens: number[] = []) => faz(c, { t: 'passar', autor: c.ordem[c.vez]! }, rolagens)
const pv = (c: Combate, id: string) => c.combatentes[id]!.pv
const marcas = (c: Combate, id: string) => c.combatentes[id]!.marcas.map((m) => m.id)

describe('gastar magia', () => {
  const c = luta(heroi('mago', 1, 1), inimigo('ogro', 5, 1))

  test('truque não gasta espaço, magia de círculo gasta', () => {
    expect(faz(c, magia('mago', 'raio-de-fogo', 0, { alvos: ['ogro'] }), [2]).combatentes.mago!.espacos).toEqual([2, 0])
    expect(faz(c, magia('mago', 'misseis-magicos', 1, { alvos: ['ogro'] }), [1, 1, 1]).combatentes.mago!.espacos).toEqual([1, 0])
  })

  test('recusas não gastam nada', () => {
    const seco = { ...c, combatentes: { ...c.combatentes, mago: { ...c.combatentes.mago!, espacos: [0, 0] as [number, number] } } }
    expect(motivo(seco, magia('mago', 'misseis-magicos', 1, { alvos: ['ogro'] }))).toBe('mago não tem mais espaços de 1º círculo.')
    expect(motivo(c, magia('mago', 'curar-ferimentos', 1, { alvos: ['mago'] }))).toBe('mago não conhece essa magia.')
    expect(motivo(c, magia('mago', 'misseis-magicos', 1))).toBe('Escolha um alvo.')
    expect(motivo(c, magia('mago', 'misseis-magicos', 1, { alvos: ['a', 'b', 'c', 'd'] }))).toBe('Escolha no máximo 3 alvos.')
    expect(motivo(c, magia('mago', 'maos-flamejantes', 1))).toBe('Escolha para onde lançar.')
    expect(motivo(luta(heroi('mago', 1, 1), inimigo('ogro', 29, 1)), magia('mago', 'raio-de-fogo', 0, { alvos: ['ogro'] }))).toBe('Ogro está fora do alcance.')
    expect(motivo(c, magia('mago', 'sono', 0, { ponto: { x: 5, y: 1 } }))).toBe('Essa magia precisa de um espaço de 1º círculo ou maior.')
  })

  test('só um espaço por turno: curar com a ação bônus e atacar só com truque', () => {
    const d = luta(heroi('clerigo', 1, 1), heroi('mago', 1, 2), inimigo('ogro', 5, 1))
    const x = faz(comPv(d, 'mago', 1), magia('clerigo', 'palavra-curativa', 1, { alvos: ['mago'] }), [1, 2])
    expect(pv(x, 'mago')).toBe(7) // 1 + 3 + 3
    expect(motivo(x, magia('clerigo', 'raio-guia', 1, { alvos: ['ogro'] }))).toBe('Só dá para gastar um espaço de magia por turno.')
    expect(pv(faz(x, magia('clerigo', 'chama-sagrada', 0, { alvos: ['ogro'] }), [6, 3]), 'ogro')).toBe(62)
  })
})

describe('magias de ataque', () => {
  const c = luta(heroi('mago', 1, 1, { nivel: 3 }), inimigo('ogro', 5, 1), inimigo('goblin', 6, 3))

  test('raio de fogo acerta com o bônus de magia', () => {
    expect(pv(faz(luta(heroi('mago', 1, 1), inimigo('ogro', 5, 1)), magia('mago', 'raio-de-fogo', 0, { alvos: ['ogro'] }), [6, 10]), 'ogro')).toBe(58)
  })

  test('mísseis mágicos nunca erram e se dividem entre os alvos', () => {
    const x = faz(c, magia('mago', 'misseis-magicos', 1, { alvos: ['ogro', 'goblin'] }), [4, 1, 2])
    expect([pv(x, 'ogro'), pv(x, 'goblin')]).toEqual([68 - 5 - 3, 10 - 2])
    // com 2º círculo são 4 dardos
    expect(pv(faz(c, magia('mago', 'misseis-magicos', 2, { alvos: ['ogro'] }), [1, 1, 1, 1]), 'ogro')).toBe(60)
  })

  test('raio ardente: três ataques, cada um com seu dado', () => {
    expect(pv(faz(c, magia('mago', 'raio-ardente', 2, { alvos: ['ogro'] }), [15, 3, 3, 2, 15, 4, 4]), 'ogro')).toBe(68 - 6 - 8)
  })

  test('truque potente: metade do dano mesmo errando', () => {
    expect(pv(faz(c, magia('mago', 'raio-de-fogo', 0, { alvos: ['ogro'] }), [2, 9]), 'ogro')).toBe(64)
  })

  test('raio guia ilumina: o próximo ataque tem vantagem, só ele', () => {
    const d = luta(heroi('clerigo', 1, 1), heroi('guerreiro', 4, 1), inimigo('ogro', 5, 1))
    let x = faz(d, magia('clerigo', 'raio-guia', 1, { alvos: ['ogro'] }), [10, 1, 1, 1, 1])
    expect(marcas(x, 'ogro')).toEqual(['guiado'])
    x = faz(passar(x), { t: 'atacar', autor: 'guerreiro', alvo: 'ogro', ataque: 'espada-longa' }, [2, 12, 1])
    expect(pv(x, 'ogro')).toBe(68 - 4 - 4)
    expect(marcas(x, 'ogro')).toEqual([])
  })

  test('raio de gelo tira 3 metros do próximo turno do alvo', () => {
    let x = faz(luta(heroi('mago', 1, 1), inimigo('ogro', 5, 1)), magia('mago', 'raio-de-gelo', 0, { alvos: ['ogro'] }), [10, 1])
    x = passar(x)
    expect(x.turno.movimento).toBe(6)
    x = passar(x)
    expect(marcas(x, 'ogro')).toEqual([])
  })
})

describe('magias de área', () => {
  test('mãos flamejantes pega o cone, com metade para quem resiste', () => {
    const c = luta(heroi('mago', 1, 5), inimigo('goblin', 2, 5, 'g1'), inimigo('goblin', 3, 6, 'g2'), inimigo('goblin', 2, 8, 'longe'), inimigo('goblin', 0, 5, 'atras'))
    const x = faz(c, magia('mago', 'maos-flamejantes', 1, { ponto: { x: 4, y: 5 } }), [2, 2, 3, 5, 15])
    expect([pv(x, 'g1'), pv(x, 'g2'), pv(x, 'longe'), pv(x, 'atras')]).toEqual([3, 7, 10, 10])
  })

  test('despedaçar atinge amigos também', () => {
    const c = luta(heroi('mago', 1, 1, { nivel: 3 }), heroi('guerreiro', 7, 1), inimigo('ogro', 8, 1))
    const x = faz(c, magia('mago', 'despedacar', 2, { ponto: { x: 8, y: 1 } }), [4, 4, 4, 1, 1])
    expect([pv(x, 'guerreiro'), pv(x, 'ogro')]).toEqual([1, 56])
  })

  test('parede protege da explosão', () => {
    const c = luta(heroi('mago', 1, 1, { nivel: 3 }), inimigo('ogro', 8, 1))
    const x = faz(c, magia('mago', 'despedacar', 2, { ponto: { x: 6, y: 1 } }), [4, 4, 4], { ...CAMPO, parede: (x) => x === 7 })
    expect(pv(x, 'ogro')).toBe(68)
  })

  test('onda trovejante empurra até 3 metros, e a parede segura', () => {
    const c = luta(heroi('mago', 1, 5, { nivel: 2 }), inimigo('ogro', 2, 5))
    const onda = magia('mago', 'onda-trovejante', 1, { ponto: { x: 3, y: 5 } })
    expect(faz(c, onda, [1, 1, 1]).combatentes.ogro).toMatchObject({ x: 4, y: 5, pv: 66 })
    expect(faz(c, onda, [1, 1, 1], { ...CAMPO, parede: (x) => x === 4 }).combatentes.ogro!.x).toBe(3)
    expect(faz(c, onda, [1, 1, 15]).combatentes.ogro).toMatchObject({ x: 2, pv: 67 })
  })
})

describe('sono e concentração', () => {
  const c = luta(heroi('mago', 1, 1), inimigo('goblin', 6, 1), heroi('guerreiro', 7, 1), inimigo('esqueleto', 6, 2))
  const dormindo = () => passar(passar(faz(c, magia('mago', 'sono', 1, { ponto: { x: 6, y: 1 } }), [5])), [5])

  test('atordoa, e no fim do turno quem falha de novo dorme; não pega amigo nem quem não dorme', () => {
    const x = faz(c, magia('mago', 'sono', 1, { ponto: { x: 6, y: 1 } }), [5])
    expect([marcas(x, 'goblin'), marcas(x, 'guerreiro'), marcas(x, 'esqueleto')]).toEqual([['incapacitado'], [], []])
    expect(marcas(dormindo(), 'goblin')).toEqual(['inconsciente', 'caido'])
    expect(marcas(passar(passar(x), [15]), 'goblin')).toEqual([])
  })

  test('dano acorda', () => {
    const x = faz(dormindo(), { t: 'atacar', autor: 'guerreiro', alvo: 'goblin', ataque: 'espada-longa' }, [5, 12, 1, 1])
    expect(marcas(x, 'goblin')).toEqual(['caido'])
  })

  test('acaba quando o mago perde a concentração por dano', () => {
    const d = luta(heroi('mago', 1, 1), inimigo('goblin', 6, 1), inimigo('ogro', 2, 1))
    const x = passar(passar(faz(d, magia('mago', 'sono', 1, { ponto: { x: 6, y: 1 } }), [5])), [5])
    const forte = { ...x, combatentes: { ...x.combatentes, mago: { ...x.combatentes.mago!, pv: 30, pvMax: 30 } } }
    const golpe: Acao = { t: 'atacar', autor: 'ogro', alvo: 'mago', ataque: 'clava' }
    expect(marcas(faz(forte, golpe, [15, 1, 1, 8]), 'goblin')).toEqual(['inconsciente', 'caido']) // 8 + 2 = 10, aguentou
    expect(marcas(faz(forte, golpe, [15, 1, 1, 7]), 'goblin')).toEqual(['caido'])
  })

  test('começar outra magia de concentração encerra a anterior', () => {
    let x = faz(luta(heroi('clerigo', 1, 1, { nivel: 2 }), heroi('mago', 1, 2)), magia('clerigo', 'bencao', 1, { alvos: ['clerigo', 'mago'] }))
    expect(marcas(x, 'mago')).toEqual(['bencao'])
    x = faz(passar(passar(x)), magia('clerigo', 'escudo-da-fe', 1, { alvos: ['mago'] }))
    expect(marcas(x, 'mago')).toEqual(['escudo-da-fe'])
    expect(x.combatentes.clerigo!.concentracao).toBe('escudo-da-fe')
  })

  test('bênção soma 1d4 no ataque e na resistência', () => {
    const d = luta(heroi('clerigo', 1, 1), heroi('guerreiro', 4, 1), inimigo('goblin', 5, 1))
    const x = faz(passar(faz(d, magia('clerigo', 'bencao', 1, { alvos: ['guerreiro'] }))), { t: 'atacar', autor: 'guerreiro', alvo: 'goblin', ataque: 'espada-longa' }, [7, 3, 1]) // 7 + 5 + 3
    expect(pv(x, 'goblin')).toBe(6)
  })
})

describe('proteção e cura', () => {
  test('armadura arcana e escudo da fé mudam a armadura', () => {
    const d = luta(heroi('mago', 1, 1), inimigo('goblin', 2, 1))
    const x = passar(faz(d, magia('mago', 'armadura-arcana', 1, { alvos: ['mago'] })))
    expect(pv(faz(x, { t: 'atacar', autor: 'goblin', alvo: 'mago', ataque: 'cimitarra' }, [10]), 'mago')).toBe(9) // 14 contra 15
    expect(pv(faz(x, { t: 'atacar', autor: 'goblin', alvo: 'mago', ataque: 'cimitarra' }, [11, 1]), 'mago')).toBe(6)
  })

  test('discípulo da vida soma 2 + círculo', () => {
    const d = comPv(luta(heroi('clerigo', 1, 1, { nivel: 3 }), heroi('guerreiro', 1, 2, { nivel: 3 })), 'guerreiro', 1)
    expect(pv(faz(d, magia('clerigo', 'curar-ferimentos', 1, { alvos: ['guerreiro'] }), [2, 2]), 'guerreiro')).toBe(1 + 4 + 3 + 3)
    expect(pv(faz(d, magia('clerigo', 'curar-ferimentos', 2, { alvos: ['guerreiro'] }), [2, 2, 2, 2]), 'guerreiro')).toBe(1 + 8 + 3 + 4)
  })

  test('auxílio aumenta a vida e acorda quem caiu', () => {
    const d = luta(heroi('clerigo', 1, 1, { nivel: 3 }), heroi('mago', 1, 2))
    const caido = { ...d, combatentes: { ...d.combatentes, mago: { ...d.combatentes.mago!, pv: 0, morte: { sucessos: 0, falhas: 2, estavel: false }, marcas: [{ id: 'inconsciente' as const }] } } }
    const x = faz(caido, magia('clerigo', 'auxilio', 2, { alvos: ['mago', 'clerigo'] }))
    expect(x.combatentes.mago).toMatchObject({ pv: 5, pvMax: 14, morte: undefined })
    expect(x.combatentes.clerigo).toMatchObject({ pv: 32, pvMax: 32 })
  })

  test('arma espiritual ataca de novo nos turnos seguintes com a ação bônus, sem gastar espaço', () => {
    const d = luta(heroi('clerigo', 1, 1, { nivel: 3 }), inimigo('ogro', 6, 1))
    expect(motivo(d, usar('clerigo', 'arma-espiritual', { alvos: ['ogro'] }))).toBe('Lance a Arma espiritual primeiro.')
    let x = faz(d, magia('clerigo', 'arma-espiritual', 2, { alvos: ['ogro'] }), [10, 4])
    expect(pv(x, 'ogro')).toBe(61)
    expect(x.turno).toMatchObject({ acao: true, bonus: false })
    x = faz(passar(passar(x)), usar('clerigo', 'arma-espiritual', { alvos: ['ogro'] }), [10, 1])
    expect(pv(x, 'ogro')).toBe(57)
    expect(x.combatentes.clerigo!.espacos).toEqual([4, 1])
  })
})

describe('habilidades', () => {
  test('retomar o fôlego', () => {
    const d = comPv(luta(heroi('guerreiro', 1, 1), inimigo('ogro', 5, 1)), 'guerreiro', 2)
    const x = faz(d, usar('guerreiro', 'retomar-o-folego'), [6])
    expect(pv(x, 'guerreiro')).toBe(9)
    expect(x.combatentes.guerreiro!.usos['retomar-o-folego']).toBe(1)
    expect(x.turno).toMatchObject({ acao: true, bonus: false })
  })

  test('surto de ação: dois ataques no mesmo turno, uma vez', () => {
    const d = luta(heroi('guerreiro', 1, 1, { nivel: 2 }), inimigo('ogro', 2, 1))
    const golpe: Acao = { t: 'atacar', autor: 'guerreiro', alvo: 'ogro', ataque: 'espada-longa' }
    expect(motivo(d, usar('guerreiro', 'surto-de-acao'))).toBe('Use sua ação primeiro: o surto dá uma segunda.')
    let x = faz(faz(d, golpe, [2]), usar('guerreiro', 'surto-de-acao'))
    x = faz(x, golpe, [2])
    expect(motivo(x, usar('guerreiro', 'surto-de-acao'))).toBe('Surto de ação só volta depois de um descanso.')
  })

  test('mira firme: vantagem, mas sem andar', () => {
    const d = luta(heroi('ladino', 1, 1, { nivel: 3 }), inimigo('ogro', 6, 1))
    const x = faz(d, usar('ladino', 'mira-firme'))
    expect(x.turno.movimento).toBe(0)
    expect(pv(faz(x, { t: 'atacar', autor: 'ladino', alvo: 'ogro', ataque: 'arco-curto' }, [2, 12, 1, 1, 1]), 'ogro')).toBe(68 - 6)
    expect(motivo(faz(d, { t: 'mover', autor: 'ladino', para: { x: 1, y: 2 } }), usar('ladino', 'mira-firme'))).toBe('Mira firme só funciona antes de andar.')
  })

  test('canalizar divindade: curar, ferir e espantar mortos-vivos', () => {
    const d = comPv(luta(heroi('clerigo', 1, 1, { nivel: 2 }), heroi('mago', 1, 2), inimigo('zumbi', 4, 1), inimigo('goblin', 4, 2)), 'mago', 1)
    expect(pv(faz(d, usar('clerigo', 'canalizar-divindade', { opcao: 'curar', alvos: ['mago'] }), [4]), 'mago')).toBe(8)
    expect(pv(faz(d, usar('clerigo', 'canalizar-divindade', { opcao: 'ferir', alvos: ['goblin'] }), [4, 15]), 'goblin')).toBe(7) // resistiu: metade de 7
    const x = faz(d, usar('clerigo', 'canalizar-divindade', { opcao: 'espantar' }), [3])
    expect(marcas(x, 'zumbi')).toEqual(['amedrontado', 'incapacitado'])
    expect(marcas(x, 'goblin')).toEqual([])
    expect(motivo(passar(passar(x)), { t: 'atacar', autor: 'zumbi', alvo: 'mago', ataque: 'pancada' })).toBe('Zumbi não consegue agir agora.')
    expect(motivo(passar(passar(x)), { t: 'mover', autor: 'zumbi', para: { x: 6, y: 1 } })).toBe('aceitou') // mas foge
  })

  test('inspiração do humano: vantagem na próxima rolagem', () => {
    const d = luta(heroi('guerreiro', 1, 1, { especie: 'humano' }), inimigo('ogro', 2, 1))
    const x = faz(d, usar('guerreiro', 'inspiracao'))
    const y = faz(x, { t: 'atacar', autor: 'guerreiro', alvo: 'ogro', ataque: 'espada-longa' }, [2, 12, 1])
    expect(pv(y, 'ogro')).toBe(64)
    expect(marcas(y, 'guerreiro')).toEqual([])
  })

  test('recusa habilidade que a pessoa não tem', () => {
    expect(motivo(luta(heroi('mago', 1, 1)), usar('mago', 'retomar-o-folego'))).toBe('mago não tem essa habilidade.')
  })

  test('teia da aranha prende e volta com 5 ou 6', () => {
    const d = luta(inimigo('aranha-gigante', 1, 1), heroi('guerreiro', 6, 1))
    let x = faz(d, magia('aranha-gigante', 'teia', 0, { alvos: ['guerreiro'] }), [5])
    expect(marcas(x, 'guerreiro')).toEqual(['contido'])
    x = passar(x)
    expect(motivo(x, { t: 'mover', autor: 'guerreiro', para: { x: 6, y: 2 } })).toBe('guerreiro está preso e não consegue andar.')
    const semTeia = passar(x, [5, 4])
    expect(motivo(semTeia, magia('aranha-gigante', 'teia', 0, { alvos: ['guerreiro'] }))).toBe('Aranha gigante ainda não pode usar Teia de novo.')
    expect(passar(x, [15, 5]).combatentes['aranha-gigante']!.usos.teia).toBe(1)
  })
})

test('toda magia tem nome, resumo e um jeito de usar', () => {
  for (const [id, m] of Object.entries(MAGIAS)) {
    expect(m.nome, id).not.toBe('')
    expect(m.resumo.length, id).toBeGreaterThan(20)
    expect(m.resumo.length, id).toBeLessThan(140)
  }
})
