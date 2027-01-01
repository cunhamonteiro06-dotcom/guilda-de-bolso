import { readFileSync } from 'node:fs'
import { aba, criarMesa, expect, rolar, sentar, test, vida } from './apoio'

const ENDERECO = 'http://127.0.0.1:8080/emulator/v1/projects/demo-guilda:securityRules'
const ATUAIS = readFileSync('firestore.rules', 'utf8')
// As regras de antes da história: as mesmas, sem os três blocos novos.
const ANTIGAS = ['segredos/historia', 'publico/agora', 'votos/{uid}'].reduce((r, bloco) => {
  const i = r.indexOf(`match /${bloco} {`)
  return r.slice(0, i) + r.slice(r.indexOf('\n      }\n', i) + 9)
}, ATUAIS)

const publicar = async (content: string) => {
  const r = await fetch(ENDERECO, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }) })
  expect(r.ok, await r.text()).toBe(true)
}

test('com as regras antigas no banco, a mesa funciona e o mestre é avisado', async ({ aparelho }) => {
  await publicar(ANTIGAS)
  try {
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
  } finally {
    await publicar(ATUAIS)
  }
})
