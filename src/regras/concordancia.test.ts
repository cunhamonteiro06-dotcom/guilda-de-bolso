import { expect, test } from 'vitest'
import { concordar } from './concordancia'
import { inimigo, heroi, luta, CAMPO } from './ajuda'
import { executar } from './combate'
import { sorteioFixo } from './dados'

test('troca a marca pelo fim certo', () => {
  expect(concordar('está pres{o} e cansad{o}', 'ela')).toBe('está presa e cansada')
  expect(concordar('está pres{o}', 'ele')).toBe('está preso')
  expect(concordar('{O} herói{}', 'ela')).toBe('{O} herói{}')
})

test('os textos da luta concordam com cada um', () => {
  const c = luta(inimigo('carnical', 2, 1), { ...heroi('mago', 1, 1), nome: 'Íris', trata: 'ela' })
  const r = executar(c, { t: 'atacar', autor: 'carnical', alvo: 'mago', ataque: 'garra' }, CAMPO, sorteioFixo([15, 1, 5]))
  expect(r.ok && r.eventos.map((e) => e.texto)).toContain('Íris está paralisada.')
  const a = luta(heroi('guerreiro', 1, 1), inimigo('aranha-gigante', 2, 1), inimigo('lobo', 9, 9))
  a.combatentes['aranha-gigante']!.pv = 1
  const f = executar(a, { t: 'atacar', autor: 'guerreiro', alvo: 'aranha-gigante', ataque: 'espada-longa' }, CAMPO, sorteioFixo([15, 1]))
  expect(f.ok && f.eventos.at(-1)!.texto).toBe('Aranha gigante foi derrotada.')
})
