import { describe, expect, test } from 'vitest'
import { CAMPO, comPv, heroi, inimigo, luta } from './ajuda'
import { executar, iniciarCombate } from './combate'
import type { Acao, Combate, Mapa } from './combate-tipos'
import { sorteioFixo } from './dados'

/** Executa e exige que dê certo. */
function faz(c: Combate, acao: Acao, rolagens: number[] = [], mapa: Mapa = CAMPO) {
  const r = executar(c, acao, mapa, sorteioFixo(rolagens))
  if (!r.ok) throw new Error(r.motivo)
  return r
}
const motivo = (c: Combate, acao: Acao, mapa: Mapa = CAMPO) => {
  const r = executar(c, acao, mapa, sorteioFixo([]))
  return r.ok ? 'aceitou' : r.motivo
}
const atacar = (autor: string, alvo: string, ataque: string): Acao => ({ t: 'atacar', autor, alvo, ataque })
const marcas = (c: Combate, id: string) => c.combatentes[id]!.marcas.map((m) => m.id)

describe('ordem e turnos', () => {
  test('a iniciativa decide a ordem; no empate, quem tem bônus maior e depois os heróis', () => {
    const c = iniciarCombate(
      [inimigo('zumbi', 5, 5), heroi('mago', 1, 1), heroi('ladino', 2, 1), inimigo('goblin', 6, 5)],
      sorteioFixo([20, 10, 9, 10]), // zumbi 18, mago 12, ladino 12, goblin 12
    )
    expect(c.ordem).toEqual(['zumbi', 'ladino', 'mago', 'goblin'])
    expect(c.rodada).toBe(1)
  })

  test('a vez passa por todos e a rodada aumenta', () => {
    let c = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 9, 9))
    c = faz(c, { t: 'passar', autor: 'guerreiro' }).combate
    expect(c.ordem[c.vez]).toBe('goblin')
    c = faz(c, { t: 'passar', autor: 'goblin' }).combate
    expect([c.ordem[c.vez], c.rodada]).toEqual(['guerreiro', 2])
  })

  test('ninguém age fora da vez', () => {
    const c = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 2, 1))
    expect(motivo(c, atacar('goblin', 'guerreiro', 'cimitarra'))).toBe('Ainda não é a vez de Goblin.')
  })

  test('nada altera o combate recebido', () => {
    const c = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 2, 1))
    const copia = structuredClone(c)
    faz(c, atacar('guerreiro', 'goblin', 'espada-longa'), [15, 8])
    expect(c).toEqual(copia)
  })
})

describe('movimento', () => {
  const c = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 3, 1), heroi('mago', 1, 3))

  test('anda até o limite e o que sobra continua disponível', () => {
    const r = faz(c, { t: 'mover', autor: 'guerreiro', para: { x: 1, y: 6 } })
    expect(r.combate.combatentes.guerreiro).toMatchObject({ x: 1, y: 6 })
    expect(r.combate.turno.movimento).toBe(1)
    expect(motivo(r.combate, { t: 'mover', autor: 'guerreiro', para: { x: 1, y: 8 } })).toBe('Longe demais: só restam 1,5 m de movimento.')
  })

  test('passa por amigos, não por inimigos, e não para em lugar ocupado', () => {
    expect(motivo(c, { t: 'mover', autor: 'guerreiro', para: { x: 3, y: 1 } })).toBe('Esse lugar está ocupado.')
    const corredor: Mapa = { largura: 30, altura: 12, parede: (_x, y) => y !== 1 }
    expect(motivo(c, { t: 'mover', autor: 'guerreiro', para: { x: 5, y: 1 } }, corredor)).toBe('Não há caminho até lá.')
    const beco: Mapa = { largura: 30, altura: 12, parede: (x) => x !== 1 }
    expect(faz(c, { t: 'mover', autor: 'guerreiro', para: { x: 1, y: 5 } }, [], beco).combate.combatentes.guerreiro!.y).toBe(5)
  })

  test('não sai do mapa nem corta quina de parede', () => {
    expect(motivo(c, { t: 'mover', autor: 'guerreiro', para: { x: -1, y: 1 } })).toBe('Não há caminho até lá.')
    const quina: Mapa = { largura: 3, altura: 3, parede: (x, y) => (x === 2 && y === 1) || (x === 1 && y === 2) }
    expect(motivo(c, { t: 'mover', autor: 'guerreiro', para: { x: 2, y: 2 } }, quina)).toBe('Não há caminho até lá.')
  })

  test('correr gasta a ação e soma o deslocamento', () => {
    const r = faz(c, { t: 'correr', autor: 'guerreiro' })
    expect(r.combate.turno).toMatchObject({ acao: false, movimento: 12 })
    expect(motivo(r.combate, { t: 'correr', autor: 'guerreiro' })).toBe('Você já usou sua ação neste turno.')
  })
})

describe('ataque', () => {
  const c = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 2, 1)) // goblin: CA 15, 10 PV

  test('acerta quando iguala a armadura, e o dano sai da vida', () => {
    const r = faz(c, atacar('guerreiro', 'goblin', 'espada-longa'), [10, 4])
    expect(r.combate.combatentes.goblin!.pv).toBe(3) // 4 + 3
    expect(r.combate.turno.acao).toBe(false)
    expect(r.eventos[0]!.texto).toBe('guerreiro ataca Goblin com Espada longa: 10 + 5 = 15, acertou!')
  })

  test('erra por um', () => {
    const r = faz(c, atacar('guerreiro', 'goblin', 'espada-longa'), [9])
    expect(r.combate.combatentes.goblin!.pv).toBe(10)
    expect(r.eventos[0]!.texto).toContain('errou')
  })

  test('20 no dado sempre acerta e dobra os dados; 1 sempre erra', () => {
    const blindado = { ...c, combatentes: { ...c.combatentes, goblin: { ...c.combatentes.goblin!, ca: 40, pv: 30 } } }
    expect(faz(blindado, atacar('guerreiro', 'goblin', 'espada-longa'), [20, 5, 6]).combate.combatentes.goblin!.pv).toBe(16)
    const papel = { ...c, combatentes: { ...c.combatentes, goblin: { ...c.combatentes.goblin!, ca: 1 } } }
    expect(faz(papel, atacar('guerreiro', 'goblin', 'espada-longa'), [1]).combate.combatentes.goblin!.pv).toBe(10)
  })

  test('recusa alvo longe, ação gasta, alvo morto e a si mesmo, sem mudar nada', () => {
    const longe = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 8, 1))
    expect(motivo(longe, atacar('guerreiro', 'goblin', 'espada-longa'))).toBe('Goblin está fora do alcance.')
    expect(motivo(faz(c, atacar('guerreiro', 'goblin', 'espada-longa'), [2]).combate, atacar('guerreiro', 'goblin', 'espada-longa'))).toBe('Você já usou sua ação neste turno.')
    expect(motivo(c, atacar('guerreiro', 'guerreiro', 'espada-longa'))).toBe('Escolha outro alvo.')
    expect(motivo(c, atacar('guerreiro', 'ninguem', 'espada-longa'))).toBe('Esse alvo não está na luta.')
    expect(motivo(c, atacar('guerreiro', 'goblin', 'bazuca'))).toBe('guerreiro não tem esse ataque.')
  })

  test('parede no meio impede o tiro', () => {
    const t = luta(heroi('ladino', 1, 1), inimigo('goblin', 7, 1))
    expect(motivo(t, atacar('ladino', 'goblin', 'arco-curto'), { ...CAMPO, parede: (x) => x === 4 })).toBe('Há algo no caminho: não dá para ver Goblin.')
  })

  test('tiro com inimigo colado ou de muito longe tem desvantagem', () => {
    const colado = luta(heroi('ladino', 1, 1), inimigo('goblin', 2, 1))
    expect(faz(colado, atacar('ladino', 'goblin', 'arco-curto'), [18, 3]).eventos[0]!.texto).toContain('errou')
    const longe = luta(heroi('ladino', 1, 1), inimigo('goblin', 20, 1))
    expect(faz(longe, atacar('ladino', 'goblin', 'arco-curto'), [18, 3]).eventos[0]!.texto).toContain('errou')
  })

  test('alvo caído: vantagem de perto, desvantagem de longe', () => {
    const cair = (x: Combate): Combate => ({ ...x, combatentes: { ...x.combatentes, goblin: { ...x.combatentes.goblin!, marcas: [{ id: 'caido' }] } } })
    expect(faz(cair(c), atacar('guerreiro', 'goblin', 'espada-longa'), [3, 12, 1]).eventos[0]!.texto).toContain('acertou')
    const t = cair(luta(heroi('ladino', 1, 1), inimigo('goblin', 7, 1)))
    expect(faz(t, atacar('ladino', 'goblin', 'arco-curto'), [18, 2]).eventos[0]!.texto).toContain('errou')
  })

  test('o pequenino rola de novo quando tira 1', () => {
    const p = luta(heroi('guerreiro', 1, 1, { especie: 'pequenino' }), inimigo('goblin', 2, 1))
    expect(faz(p, atacar('guerreiro', 'goblin', 'espada-longa'), [1, 16, 2]).combate.combatentes.goblin!.pv).toBe(5)
  })

  test('crítico aprimorado do guerreiro de nível 3: 19 também vale', () => {
    const g = luta(heroi('guerreiro', 1, 1, { nivel: 3 }), inimigo('ogro', 2, 1))
    expect(faz(g, atacar('guerreiro', 'ogro', 'espada-longa'), [19, 3, 4]).combate.combatentes.ogro!.pv).toBe(68 - 10)
  })
})

describe('ataque furtivo', () => {
  test('entra com amigo colado no alvo, uma vez por turno', () => {
    const c = luta(heroi('ladino', 1, 1), heroi('guerreiro', 3, 1), inimigo('ogro', 2, 1))
    const r = faz(c, atacar('ladino', 'ogro', 'espada-curta'), [15, 4, 5]) // 4 + 3, mais 5 do furtivo
    expect(r.combate.combatentes.ogro!.pv).toBe(68 - 12)
    expect(r.combate.turno.furtivo).toBe(false)
  })

  test('não entra sozinho nem com desvantagem', () => {
    const so = luta(heroi('ladino', 1, 1), inimigo('ogro', 2, 1))
    expect(faz(so, atacar('ladino', 'ogro', 'espada-curta'), [15, 4]).combate.combatentes.ogro!.pv).toBe(68 - 7)
    const tiro = luta(heroi('ladino', 1, 1), heroi('guerreiro', 3, 1), inimigo('ogro', 2, 1))
    expect(faz(tiro, atacar('ladino', 'ogro', 'arco-curto'), [15, 15, 4]).combate.combatentes.ogro!.pv).toBe(68 - 7)
  })

  test('no crítico os dados do furtivo também dobram', () => {
    const c = luta(heroi('ladino', 1, 1), heroi('guerreiro', 3, 1), inimigo('ogro', 2, 1))
    expect(faz(c, atacar('ladino', 'ogro', 'espada-curta'), [20, 1, 2, 3, 4]).combate.combatentes.ogro!.pv).toBe(68 - 13)
  })
})

describe('cair, morrer e voltar', () => {
  const c = luta(inimigo('goblin', 2, 1), heroi('guerreiro', 1, 1), heroi('clerigo', 1, 2)) // guerreiro anão: 13 PV

  test('herói com 0 de vida cai inconsciente, monstro morre', () => {
    const r = faz(comPv(c, 'guerreiro', 3), atacar('goblin', 'guerreiro', 'cimitarra'), [19, 4])
    expect(r.combate.combatentes.guerreiro).toMatchObject({ pv: 0, morto: false, morte: { sucessos: 0, falhas: 0 } })
    expect(marcas(r.combate, 'guerreiro')).toEqual(expect.arrayContaining(['inconsciente', 'caido']))
    const m = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 2, 1), inimigo('lobo', 9, 9))
    const fim = faz(comPv(m, 'goblin', 1), atacar('guerreiro', 'goblin', 'espada-longa'), [15, 1]).combate
    expect(fim.combatentes.goblin!.morto).toBe(true)
    expect(fim.fim).toBeUndefined()
  })

  test('sobra de dano igual à vida máxima mata na hora', () => {
    const forte = { ...c, combatentes: { ...c.combatentes, goblin: { ...c.combatentes.goblin!, ataques: [{ ...c.combatentes.goblin!.ataques[0]!, dano: '14' }] } } }
    expect(faz(comPv(forte, 'guerreiro', 1), atacar('goblin', 'guerreiro', 'cimitarra'), [19]).combate.combatentes.guerreiro!.morto).toBe(true)
    expect(faz(comPv(forte, 'guerreiro', 2), atacar('goblin', 'guerreiro', 'cimitarra'), [19]).combate.combatentes.guerreiro!.morto).toBe(false)
  })

  const caido = () => faz(faz(comPv(c, 'guerreiro', 1), atacar('goblin', 'guerreiro', 'cimitarra'), [19, 1]).combate, { t: 'passar', autor: 'goblin' }).combate

  test('3 sucessos estabilizam, 3 falhas matam', () => {
    const rodada = (x: Combate, d: number) => {
      let y = faz(x, { t: 'morte', autor: 'guerreiro' }, [d]).combate
      for (const autor of ['guerreiro', 'clerigo', 'goblin']) if (!y.fim && y.ordem[y.vez] === autor) y = faz(y, { t: 'passar', autor }).combate
      return y
    }
    let bom = caido()
    for (const d of [10, 15, 19]) bom = rodada(bom, d)
    expect(bom.combatentes.guerreiro).toMatchObject({ pv: 0, morto: false, morte: { estavel: true } })
    let mau = caido()
    for (const d of [9, 5, 2]) mau = rodada(mau, d)
    expect(mau.combatentes.guerreiro!.morto).toBe(true)
  })

  test('20 acorda com 1 de vida, 1 vale duas falhas', () => {
    const acordou = faz(caido(), { t: 'morte', autor: 'guerreiro' }, [20]).combate
    expect(acordou.combatentes.guerreiro).toMatchObject({ pv: 1, morte: undefined })
    expect(marcas(acordou, 'guerreiro')).toEqual(['caido'])
    expect(acordou.turno.acao).toBe(true) // pode agir neste mesmo turno
    expect(faz(caido(), { t: 'morte', autor: 'guerreiro' }, [1]).combate.combatentes.guerreiro!.morte!.falhas).toBe(2)
  })

  test('quem passa a vez caído rola do mesmo jeito: não dá para fugir do teste', () => {
    const r = faz(caido(), { t: 'passar', autor: 'guerreiro' }, [4])
    expect(r.combate.combatentes.guerreiro!.morte!.falhas).toBe(1)
  })

  test('dano em quem está caído conta como falha', () => {
    const x = faz(comPv(c, 'guerreiro', 1), atacar('goblin', 'guerreiro', 'cimitarra'), [19, 1]).combate
    const y = { ...x, turno: { ...x.turno, acao: true } }
    // De perto, acertar quem está inconsciente é sempre crítico: duas falhas.
    expect(faz(y, atacar('goblin', 'guerreiro', 'cimitarra'), [12, 15, 1, 1]).combate.combatentes.guerreiro!.morte!.falhas).toBe(2)
  })

  test('poção acorda, zera as falhas e não passa do máximo', () => {
    let x = faz(caido(), { t: 'morte', autor: 'guerreiro' }, [5]).combate
    x = faz(x, { t: 'passar', autor: 'guerreiro' }).combate
    const r = faz(x, { t: 'pocao', autor: 'clerigo', alvo: 'guerreiro' }, [4, 4]).combate
    expect(r.combatentes.guerreiro).toMatchObject({ pv: 10, morte: undefined })
    expect(marcas(r, 'guerreiro')).toEqual(['caido'])
    expect(r.combatentes.clerigo!.pocoes).toBe(0)
    expect(r.turno).toMatchObject({ acao: true, bonus: false })
    expect(motivo({ ...r, turno: { ...r.turno, bonus: true } }, { t: 'pocao', autor: 'clerigo', alvo: 'guerreiro' })).toBe('clerigo não tem mais poções.')
    const cheio = faz(luta(heroi('clerigo', 1, 1)), { t: 'pocao', autor: 'clerigo', alvo: 'clerigo' }, [4, 4]).combate.combatentes.clerigo!
    expect(cheio.pv).toBe(cheio.pvMax)
  })

  test('estabilizar: Medicina com dificuldade 10', () => {
    const x = faz(caido(), { t: 'passar', autor: 'guerreiro' }, [12]).combate
    expect(faz(x, { t: 'estabilizar', autor: 'clerigo', alvo: 'guerreiro' }, [5]).combate.combatentes.guerreiro!.morte!.estavel).toBe(true) // 5 + 5
    expect(faz(x, { t: 'estabilizar', autor: 'clerigo', alvo: 'guerreiro' }, [4]).combate.combatentes.guerreiro!.morte!.estavel).toBe(false)
  })

  test('morto não volta com poção', () => {
    const x = { ...luta(heroi('clerigo', 1, 1), heroi('mago', 1, 2)) }
    x.combatentes.mago = { ...x.combatentes.mago!, pv: 0, morto: true }
    expect(motivo(x, { t: 'pocao', autor: 'clerigo', alvo: 'mago' })).toBe('mago está morto.')
  })

  test('a luta acaba quando um lado inteiro cai, e depois disso ninguém age', () => {
    const v = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 2, 1))
    const fim = faz(comPv(v, 'goblin', 1), atacar('guerreiro', 'goblin', 'espada-longa'), [15, 1]).combate
    expect(fim.fim).toBe('herois')
    expect(motivo(fim, { t: 'passar', autor: 'guerreiro' })).toBe('A luta já acabou.')
    const d = luta(inimigo('goblin', 2, 1), heroi('mago', 1, 1))
    expect(faz(comPv(d, 'mago', 1), atacar('goblin', 'mago', 'cimitarra'), [19, 1]).combate.fim).toBe('monstros')
  })
})

describe('monstros', () => {
  test('zumbi pode continuar de pé com 1 de vida, menos contra luz ou crítico', () => {
    const c = comPv(luta(heroi('guerreiro', 1, 1), inimigo('zumbi', 2, 1), inimigo('goblin', 9, 9)), 'zumbi', 4)
    // dano 5 + 3 = 8; dificuldade 5 + 8 = 13; zumbi soma 3
    expect(faz(c, atacar('guerreiro', 'zumbi', 'espada-longa'), [15, 5, 10]).combate.combatentes.zumbi).toMatchObject({ pv: 1, morto: false })
    expect(faz(c, atacar('guerreiro', 'zumbi', 'espada-longa'), [15, 5, 9]).combate.combatentes.zumbi!.morto).toBe(true)
    expect(faz(c, atacar('guerreiro', 'zumbi', 'espada-longa'), [20, 5, 5]).combate.combatentes.zumbi!.morto).toBe(true)
  })

  test('esqueleto sofre o dobro com pancada', () => {
    const c = luta(heroi('clerigo', 1, 1), inimigo('esqueleto', 2, 1))
    expect(faz(c, atacar('clerigo', 'esqueleto', 'maca'), [15, 2]).combate.combatentes.esqueleto!.pv).toBe(13 - 8)
  })

  test('lobo ataca com vantagem em bando e derruba', () => {
    const c = luta(inimigo('lobo', 2, 1, 'lobo1'), inimigo('lobo', 1, 2, 'lobo2'), heroi('mago', 1, 1))
    const r = faz(c, atacar('lobo1', 'mago', 'mordida'), [2, 14, 1])
    expect(r.combate.combatentes.mago!.pv).toBe(9 - 3)
    expect(marcas(r.combate, 'mago')).toEqual(['caido'])
  })

  test('levantar gasta metade do deslocamento', () => {
    let c = luta(inimigo('lobo', 2, 1), heroi('mago', 1, 1))
    c = faz(c, atacar('lobo', 'mago', 'mordida'), [14, 1]).combate
    c = faz(c, { t: 'passar', autor: 'lobo' }).combate
    expect(motivo(c, { t: 'mover', autor: 'mago', para: { x: 1, y: 2 } })).toBe('mago está no chão: levante-se primeiro.')
    c = faz(c, { t: 'levantar', autor: 'mago' }).combate
    expect(marcas(c, 'mago')).toEqual([])
    expect(c.turno.movimento).toBe(3)
  })

  test('chefe goblin ataca duas vezes com uma ação', () => {
    let c = luta(inimigo('chefe-goblin', 2, 1), heroi('guerreiro', 1, 1))
    c = faz(c, atacar('chefe-goblin', 'guerreiro', 'cimitarra'), [2]).combate
    expect(c.turno).toMatchObject({ acao: false, ataques: 1 })
    c = faz(c, atacar('chefe-goblin', 'guerreiro', 'cimitarra'), [3]).combate
    expect(motivo(c, atacar('chefe-goblin', 'guerreiro', 'cimitarra'))).toContain('já usou sua ação')
  })

  test('garra do carniçal paralisa; elfo é imune', () => {
    const c = luta(inimigo('carnical', 2, 1), heroi('mago', 1, 1))
    const r = faz(c, atacar('carnical', 'mago', 'garra'), [15, 1, 5]) // Con 5 + 2 = 7, contra 10
    expect(marcas(r.combate, 'mago')).toEqual(['paralisado'])
    const e = luta(inimigo('carnical', 2, 1), heroi('mago', 1, 1, { especie: 'elfo' }))
    expect(marcas(faz(e, atacar('carnical', 'mago', 'garra'), [15, 1]).combate, 'mago')).toEqual([])
  })
})

describe('esquivar e esconder', () => {
  test('esquivar: os ataques têm desvantagem até o próximo turno', () => {
    let c = luta(heroi('guerreiro', 1, 1), inimigo('goblin', 2, 1))
    c = faz(faz(c, { t: 'esquivar', autor: 'guerreiro' }).combate, { t: 'passar', autor: 'guerreiro' }).combate
    c = faz(c, atacar('goblin', 'guerreiro', 'cimitarra'), [19, 3]).combate
    expect(c.combatentes.guerreiro!.pv).toBe(13)
    c = faz(c, { t: 'passar', autor: 'goblin' }).combate
    expect(marcas(c, 'guerreiro')).toEqual([])
  })

  test('esconder: dificuldade 15, e o ataque seguinte tem vantagem e revela', () => {
    const c = luta(heroi('ladino', 1, 1, { nivel: 2 }), inimigo('ogro', 6, 1))
    expect(marcas(faz(c, { t: 'esconder', autor: 'ladino', bonus: true }, [7]).combate, 'ladino')).toEqual([])
    const e = faz(c, { t: 'esconder', autor: 'ladino', bonus: true }, [8]).combate // 8 + 7
    expect(marcas(e, 'ladino')).toEqual(['escondido'])
    expect(e.turno).toMatchObject({ acao: true, bonus: false })
    const r = faz(e, atacar('ladino', 'ogro', 'arco-curto'), [3, 12, 1, 6]) // com vantagem entra o furtivo
    expect(r.combate.combatentes.ogro!.pv).toBe(68 - 10)
    expect(marcas(r.combate, 'ladino')).toEqual([])
  })

  test('só o ladino de nível 2 se esconde com a ação bônus, e nunca com um inimigo colado', () => {
    expect(motivo(luta(heroi('ladino', 1, 1), inimigo('ogro', 6, 1)), { t: 'esconder', autor: 'ladino', bonus: true })).toBe('ladino ainda não tem Ação ardilosa.')
    expect(motivo(luta(heroi('ladino', 1, 1), inimigo('ogro', 2, 1)), { t: 'esconder', autor: 'ladino' })).toBe('Há um inimigo perto demais para se esconder.')
  })
})
