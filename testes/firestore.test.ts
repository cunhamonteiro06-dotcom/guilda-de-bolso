import { readFileSync } from 'node:fs'
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, setLogLevel } from 'firebase/firestore'
import { afterAll, beforeAll, expect, test } from 'vitest'

let ambiente: RulesTestEnvironment

beforeAll(async () => {
  setLogLevel('silent') // as recusas esperadas não poluem a saída
  ambiente = await initializeTestEnvironment({
    projectId: 'demo-guilda',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
  await ambiente.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'mesas/ABCDEF'), { nome: 'Teste' })
  })
})

afterAll(() => ambiente.cleanup())

test('o documento de teste existe (a recusa não é por falta de dados)', async () => {
  await ambiente.withSecurityRulesDisabled(async (ctx) => {
    expect((await getDoc(doc(ctx.firestore(), 'mesas/ABCDEF'))).exists()).toBe(true)
  })
})

test.each([
  ['visitante sem login', () => ambiente.unauthenticatedContext()],
  ['usuário anônimo', () => ambiente.authenticatedContext('ana')],
])('%s não lê nem grava sem uma regra específica', async (_nome, contexto) => {
  const mesa = doc(contexto().firestore(), 'mesas/ABCDEF')
  await assertFails(getDoc(mesa))
  await assertFails(setDoc(mesa, { nome: 'Invasão' }))
})
