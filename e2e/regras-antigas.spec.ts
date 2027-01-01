import { readFileSync } from 'node:fs'
import { aba, criarMesa, expect, rolar, sentar, test, vida } from './apoio'

// As regras são coladas à mão no Firebase, então o site novo sempre encontra as antigas por um tempo.
// Estas são cópias exatas do que já esteve publicado.
const ENDERECO = 'http://127.0.0.1:8080/emulator/v1/projects/demo-guilda:securityRules'
const publicar = async (arquivo: string) => {
  const content = readFileSync(arquivo, 'utf8')
  const r = await fetch(ENDERECO, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }) })
  expect(r.ok, await r.text()).toBe(true)
}

test.describe.configure({ mode: 'serial' }) // as regras valem para o emulador inteiro
test.afterEach(() => publicar('firestore.rules'))

test('regras de antes da história: a mesa funciona e o mestre é avisado', async ({ aparelho }) => {
  await publicar('testes/regras-antigas/antes-da-historia.rules')
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  await expect(mestre.getByRole('heading', { name: 'Falta atualizar o Firebase' })).toBeVisible()
  const lia = await aparelho('lia')
  await sentar(lia, codigo, 'Lia', 'Bento')
  await aba(lia, 'Ações')
  await lia.getByRole('button', { name: /^Atletismo/ }).click()
  await rolar(lia)
  await aba(mestre, 'Heróis')
  await expect(vida(mestre, 'Bento Ferraz')).toBeVisible()
})

test('regras de antes do combate: a história continua funcionando', async ({ aparelho }) => {
  await publicar('testes/regras-antigas/antes-do-combate.rules')
  const mestre = await aparelho('mestre', { width: 1280, height: 800 })
  const codigo = await criarMesa(mestre)
  const lia = await aparelho('lia')
  await sentar(lia, codigo, 'Lia', 'Bento')
  await mestre.getByRole('button', { name: 'Começar a aventura' }).click()
  await expect(lia.getByRole('heading', { name: 'A praça às escuras' })).toBeVisible()
})
