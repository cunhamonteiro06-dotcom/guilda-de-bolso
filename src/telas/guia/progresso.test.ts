import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// O módulo guarda uma cópia na memória, então cada teste recebe um novo.
const abrir = () => import('./progresso')
const cofre = new Map<string, string>()

beforeEach(() => {
  vi.resetModules()
  cofre.clear()
  vi.stubGlobal('localStorage', { getItem: (k: string) => cofre.get(k) ?? null, setItem: (k: string, v: string) => cofre.set(k, v) })
})
afterEach(() => vi.unstubAllGlobals())

const NADA = { licao: null, treinadas: [], pronto: false }

test('começa do zero e lembra onde parou depois de recarregar', async () => {
  let m = await abrir()
  expect(m.lerProgresso()).toEqual(NADA)
  m.salvarProgresso({ licao: 'dado', treinadas: ['falar'], pronto: false })
  vi.resetModules()
  m = await abrir()
  expect(m.lerProgresso()).toEqual({ licao: 'dado', treinadas: ['falar'], pronto: false })
})

test('anotação estragada conta como nada feito', async () => {
  for (const lixo of ['{', 'null', '[]', '{"treinadas":3}', '{"treinadas":[1,2],"pronto":"sim"}']) {
    cofre.set('guilda-guia', lixo)
    vi.resetModules()
    expect((await abrir()).lerProgresso(), lixo).toEqual(NADA)
  }
})

test('com o armazenamento bloqueado, vale enquanto a página estiver aberta', async () => {
  const bloqueado = () => { throw new DOMException('bloqueado', 'SecurityError') }
  vi.stubGlobal('localStorage', { getItem: bloqueado, setItem: bloqueado })
  const m = await abrir()
  expect(m.lerProgresso()).toEqual(NADA)
  m.salvarProgresso({ licao: 'cair', treinadas: ['falar'], pronto: true })
  expect(m.lerProgresso().pronto).toBe(true)
})
