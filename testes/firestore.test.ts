import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, setLogLevel, updateDoc, where, writeBatch, type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest'
import { HEROIS } from '../src/conteudo/herois'

const MESA = 'mesas/ABCDEF'
const CHAVE = 'AAAA-BBBB-CCCC'
const heroi = { ...HEROIS[0]!.personagem }
let ambiente: RulesTestEnvironment

/** O banco visto por uma pessoa: mestre, lia, rui ou alguém de fora. */
const por = (uid: string) => ambiente.authenticatedContext(uid).firestore() as unknown as Firestore
const semLogin = () => ambiente.unauthenticatedContext().firestore() as unknown as Firestore
const em = (uid: string, ...caminho: string[]) => doc(por(uid), [MESA, ...caminho].join('/'))

function criacao(uid: string, codigo = 'GHJKMN', mudar: Record<string, unknown> = {}) {
  const db = por(uid)
  const lote = writeBatch(db)
  lote.set(doc(db, `mesas/${codigo}`), { nome: 'Nova', criador: uid, trancada: false, criadaEm: serverTimestamp(), ...mudar })
  lote.set(doc(db, `mesas/${codigo}/segredos/chave`), { valor: CHAVE })
  lote.set(doc(db, `mesas/${codigo}/mestres/${uid}`), { chave: CHAVE })
  return lote.commit()
}
const entrada = (nome = 'Zeca') => ({ nome, removido: false, entrouEm: serverTimestamp() })
const lancamento = (autor: string, mais: Record<string, unknown> = {}) => ({
  autor, nome: 'Lia', tipo: 'teste', titulo: 'Percepção', texto: '14 + 3 = 17', valor: 17, d20: [14], destaque: null, em: serverTimestamp(), ...mais,
})

beforeAll(async () => {
  setLogLevel('silent') // as recusas esperadas não poluem a saída
  ambiente = await initializeTestEnvironment({
    projectId: 'demo-guilda',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => ambiente.cleanup())

beforeEach(async () => {
  await ambiente.clearFirestore()
  await ambiente.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore
    await setDoc(doc(db, MESA), { nome: 'Quinta à noite', criador: 'mestre', trancada: false, criadaEm: new Date() })
    await setDoc(doc(db, `${MESA}/segredos/chave`), { valor: CHAVE })
    await setDoc(doc(db, `${MESA}/mestres/mestre`), { chave: CHAVE })
    for (const uid of ['lia', 'rui']) {
      await setDoc(doc(db, `${MESA}/jogadores/${uid}`), { nome: uid, removido: false, entrouEm: new Date() })
      await setDoc(doc(db, `${MESA}/personagens/p-${uid}`), { ...heroi, dono: uid })
    }
    await setDoc(doc(db, `${MESA}/jogadores/expulso`), { nome: 'X', removido: true, entrouEm: new Date() })
    await setDoc(doc(db, `${MESA}/registro/r1`), { ...lancamento('lia'), em: new Date() })
  })
})

describe('mesa', () => {
  test('quem tem o código e fez login vê a mesa; sem login, não', async () => {
    await assertSucceeds(getDoc(em('estranho')))
    await assertFails(getDoc(doc(semLogin(), MESA)))
  })
  test('ninguém lista as mesas, nem o mestre', async () => {
    await assertFails(getDocs(collection(por('mestre'), 'mesas')))
    await assertFails(getDocs(query(collection(por('mestre'), 'mesas'), limit(1))))
  })
  test('cria uma mesa completa em seu próprio nome', async () => {
    await assertSucceeds(criacao('ana'))
  })
  test('não cria em nome de outro, por cima de outra, com código errado ou nome enorme', async () => {
    await assertFails(criacao('ana', 'GHJKMN', { criador: 'lia' }))
    await assertFails(criacao('ana', 'ABCDEF'))
    await assertFails(criacao('ana', 'abc'))
    await assertFails(criacao('ana', 'GHJKMI')) // I se confunde com 1
    await assertFails(criacao('ana', 'GHJKMN', { nome: 'x'.repeat(61) }))
    await assertFails(criacao('ana', 'GHJKMN', { extra: 1 }))
  })
  test('não cria uma mesa sem mestre', async () => {
    await assertFails(setDoc(doc(por('ana'), 'mesas/GHJKMN'), { nome: 'Nova', criador: 'ana', trancada: false, criadaEm: serverTimestamp() }))
  })
  test('só o mestre tranca e muda o nome, e ninguém troca o criador', async () => {
    await assertSucceeds(updateDoc(em('mestre'), { trancada: true }))
    await assertFails(updateDoc(em('lia'), { trancada: false }))
    await assertFails(updateDoc(em('mestre'), { criador: 'lia' }))
  })
})

describe('mestre', () => {
  test('a chave é lida só pelo mestre, e não muda', async () => {
    await assertSucceeds(getDoc(em('mestre', 'segredos', 'chave')))
    await assertFails(getDoc(em('lia', 'segredos', 'chave')))
    await assertFails(setDoc(em('mestre', 'segredos', 'chave'), { valor: 'OUTR-OUTR-OUTR' }))
  })
  test('com a chave certa, outro aparelho vira mestre; com a errada, não', async () => {
    await assertFails(setDoc(em('novo', 'mestres', 'novo'), { chave: 'AAAA-BBBB-CCCD' }))
    await assertFails(getDoc(em('novo', 'segredos', 'chave')))
    await assertSucceeds(setDoc(em('novo', 'mestres', 'novo'), { chave: CHAVE }))
    await assertSucceeds(getDoc(em('novo', 'segredos', 'chave')))
  })
  test('ninguém se promove por outro nem lê a lista de mestres', async () => {
    await assertFails(setDoc(em('lia', 'mestres', 'rui'), { chave: CHAVE }))
    await assertFails(getDoc(em('lia', 'mestres', 'mestre')))
    await assertSucceeds(getDoc(em('lia', 'mestres', 'lia'))) // saber que não é mestre
    await assertFails(getDocs(collection(por('lia'), `${MESA}/mestres`)))
  })
  test('quem criou não consegue recriar o segredo depois', async () => {
    await assertFails(deleteDoc(em('mestre', 'segredos', 'chave')))
    await assertFails(updateDoc(em('mestre', 'segredos', 'chave'), { valor: 'OUTR-OUTR-OUTR' }))
  })
})

describe('jogadores', () => {
  test('entra com o próprio nome; não entra por outro, sem nome ou com campo a mais', async () => {
    await assertSucceeds(setDoc(em('zeca', 'jogadores', 'zeca'), entrada()))
    await assertFails(setDoc(em('zeca', 'jogadores', 'outro'), entrada()))
    await assertFails(setDoc(em('zeca', 'jogadores', 'zeca'), { ...entrada(), nome: '' }))
    await assertFails(setDoc(em('zeca', 'jogadores', 'zeca'), { ...entrada(), nome: 'x'.repeat(31) }))
    await assertFails(setDoc(em('zeca', 'jogadores', 'zeca'), { ...entrada(), mestre: true }))
  })
  test('mesa trancada ou inexistente não aceita gente nova', async () => {
    await updateDoc(em('mestre'), { trancada: true })
    await assertFails(setDoc(em('zeca', 'jogadores', 'zeca'), entrada()))
    await assertFails(setDoc(doc(por('zeca'), 'mesas/ZZZZZZ/jogadores/zeca'), entrada()))
  })
  test('membros veem quem está na mesa; quem é de fora vê só a própria entrada', async () => {
    await assertSucceeds(getDocs(collection(por('lia'), `${MESA}/jogadores`)))
    await assertSucceeds(getDocs(collection(por('mestre'), `${MESA}/jogadores`)))
    await assertFails(getDocs(collection(por('estranho'), `${MESA}/jogadores`)))
    await assertSucceeds(getDoc(em('estranho', 'jogadores', 'estranho')))
  })
  test('o mestre remove, e o removido não lê mais nada nem volta sozinho', async () => {
    await assertSucceeds(updateDoc(em('mestre', 'jogadores', 'rui'), { removido: true }))
    await assertFails(getDocs(collection(por('rui'), `${MESA}/personagens`)))
    await assertFails(updateDoc(em('rui', 'jogadores', 'rui'), { removido: false }))
    await assertFails(setDoc(em('rui', 'jogadores', 'rui'), entrada()))
    await assertFails(deleteDoc(em('rui', 'jogadores', 'rui')))
    await assertSucceeds(getDoc(em('rui', 'jogadores', 'rui'))) // para a tela explicar
  })
  test('cada um muda só o próprio nome', async () => {
    await assertSucceeds(updateDoc(em('lia', 'jogadores', 'lia'), { nome: 'Lia M.' }))
    await assertFails(updateDoc(em('lia', 'jogadores', 'rui'), { nome: 'bobo' }))
  })
})

describe('personagens', () => {
  const novo = (dono: string | null, mais: Record<string, unknown> = {}) => ({ ...heroi, dono, ...mais })
  test('membros leem todos; quem é de fora e quem foi removido, nenhum', async () => {
    await assertSucceeds(getDocs(collection(por('lia'), `${MESA}/personagens`)))
    await assertFails(getDocs(collection(por('estranho'), `${MESA}/personagens`)))
    await assertFails(getDocs(collection(por('expulso'), `${MESA}/personagens`)))
  })
  test('cria o próprio herói, não o de outro, e de fora ninguém cria', async () => {
    await assertSucceeds(setDoc(em('lia', 'personagens', 'n1'), novo('lia')))
    await assertFails(setDoc(em('lia', 'personagens', 'n2'), novo('rui')))
    await assertFails(setDoc(em('estranho', 'personagens', 'n3'), novo('estranho')))
  })
  test('o dono muda a própria ficha; outro jogador, não; o mestre, sim', async () => {
    await assertSucceeds(updateDoc(em('lia', 'personagens', 'p-lia'), { pv: 3 }))
    await assertFails(updateDoc(em('rui', 'personagens', 'p-lia'), { pv: 0 }))
    await assertSucceeds(updateDoc(em('mestre', 'personagens', 'p-lia'), { pv: 5 }))
  })
  test('só o mestre entrega o herói a outra pessoa', async () => {
    await assertFails(updateDoc(em('lia', 'personagens', 'p-lia'), { dono: 'rui' }))
    await assertSucceeds(updateDoc(em('mestre', 'personagens', 'p-lia'), { dono: 'rui' }))
  })
  test('recusa ficha quebrada ou inchada', async () => {
    for (const mal of [{ pv: -1 }, { pv: 'muito' }, { pv: 1000 }, { nivel: 9 }, { nome: '' }, { nome: 'x'.repeat(41) }, { historia: 'x'.repeat(1001) }, { invasor: true }, { espacos: [99, 0, 0] }, { trata: 'x' }, { visual: { pele: 9, cabelo: 0, cor: 0, barba: false } }]) {
      await assertFails(updateDoc(em('lia', 'personagens', 'p-lia'), mal))
    }
  })
  test('só o mestre apaga', async () => {
    await assertFails(deleteDoc(em('lia', 'personagens', 'p-lia')))
    await assertSucceeds(deleteDoc(em('mestre', 'personagens', 'p-lia')))
  })
})

describe('registro', () => {
  const registro = (uid: string) => collection(por(uid), `${MESA}/registro`)
  test('membros leem os últimos e acrescentam em nome próprio', async () => {
    await assertSucceeds(getDocs(query(registro('lia'), orderBy('em', 'desc'), limit(50))))
    await assertSucceeds(setDoc(doc(registro('lia'), 'a'), lancamento('lia')))
    await assertSucceeds(setDoc(doc(registro('mestre'), 'b'), lancamento('mestre')))
    await assertFails(getDocs(query(registro('estranho'), limit(5))))
    await assertFails(setDoc(doc(registro('estranho'), 'c'), lancamento('estranho')))
  })
  test('não dá para falsificar autor, hora ou mudar o que já foi rolado', async () => {
    await assertFails(setDoc(doc(registro('lia'), 'd'), lancamento('rui')))
    await assertFails(setDoc(doc(registro('lia'), 'e'), lancamento('lia', { em: new Date(2020, 1, 1) })))
    await assertFails(setDoc(doc(registro('lia'), 'f'), lancamento('lia', { texto: 'x'.repeat(301) })))
    await assertFails(updateDoc(em('lia', 'registro', 'r1'), { texto: '20' }))
    await assertFails(deleteDoc(em('lia', 'registro', 'r1')))
    await assertSucceeds(deleteDoc(em('mestre', 'registro', 'r1')))
  })
  test('ninguém lê a lista inteira de uma vez', async () => {
    await assertFails(getDocs(registro('lia')))
    await assertFails(getDocs(query(registro('lia'), limit(500))))
  })
})

describe('história', () => {
  const agora = (mais: Record<string, unknown> = {}) => ({
    cena: { id: 'praca', titulo: 'A praça', lugar: 'praca', objetivo: 'Achem o sino.' },
    pedido: null,
    votacao: { id: 'v1', pergunta: 'Para onde?', opcoes: [{ id: 'a', texto: 'Torre' }, { id: 'b', texto: 'Mata' }], aberta: true, vencedora: null },
    ...mais,
  })
  const historia = (mais: Record<string, unknown> = {}) => ({ cena: 'praca', vistas: ['praca'], escolhas: { inicio: 'a' }, cd: 12, notas: 'O coveiro mente.', ...mais })
  const voto = (opcao = 'a', votacao = 'v1') => ({ votacao, opcao })

  test('só o mestre conduz; todos da mesa acompanham', async () => {
    await assertSucceeds(setDoc(em('mestre', 'publico', 'agora'), agora()))
    await assertSucceeds(getDoc(em('lia', 'publico', 'agora')))
    await assertFails(getDoc(em('estranho', 'publico', 'agora')))
    await assertFails(getDoc(em('expulso', 'publico', 'agora')))
    await assertFails(setDoc(em('lia', 'publico', 'agora'), agora()))
    await assertFails(setDoc(em('mestre', 'publico', 'agora'), agora({ cd: 12 }))) // a dificuldade não escapa por engano
  })

  test('o que é do mestre, nenhum jogador lê', async () => {
    await assertSucceeds(setDoc(em('mestre', 'segredos', 'historia'), historia()))
    await assertSucceeds(updateDoc(em('mestre', 'segredos', 'historia'), { notas: 'Nova' }))
    await assertSucceeds(getDoc(em('mestre', 'segredos', 'historia')))
    await assertFails(getDoc(em('lia', 'segredos', 'historia')))
    await assertFails(setDoc(em('lia', 'segredos', 'historia'), historia()))
  })

  test('cada um vota por si, e pode mudar enquanto está aberta', async () => {
    await setDoc(em('mestre', 'publico', 'agora'), agora())
    await assertSucceeds(setDoc(em('lia', 'votos', 'lia'), voto('a')))
    await assertSucceeds(setDoc(em('lia', 'votos', 'lia'), voto('b')))
    await assertFails(setDoc(em('lia', 'votos', 'rui'), voto()))
    await assertFails(setDoc(em('estranho', 'votos', 'estranho'), voto()))
    await assertFails(setDoc(em('expulso', 'votos', 'expulso'), voto()))
    await assertSucceeds(getDocs(collection(por('rui'), `${MESA}/votos`)))
    await assertFails(getDocs(collection(por('estranho'), `${MESA}/votos`)))
  })

  test('não vota em votação encerrada, trocada ou que não existe', async () => {
    await assertFails(setDoc(em('lia', 'votos', 'lia'), voto())) // ainda não há nada
    await setDoc(em('mestre', 'publico', 'agora'), agora({ votacao: null }))
    await assertFails(setDoc(em('lia', 'votos', 'lia'), voto()))
    await setDoc(em('mestre', 'publico', 'agora'), agora())
    await assertFails(setDoc(em('lia', 'votos', 'lia'), voto('a', 'v0')))
    await setDoc(em('mestre', 'publico', 'agora'), agora({ votacao: { ...agora().votacao, aberta: false, vencedora: 'a' } }))
    await assertFails(setDoc(em('lia', 'votos', 'lia'), voto()))
  })

  test('a rolagem pode dizer a qual pedido responde', async () => {
    await assertSucceeds(setDoc(em('lia', 'registro', 'p1'), lancamento('lia', { pedido: 'abc' })))
    await assertFails(setDoc(em('lia', 'registro', 'p2'), lancamento('lia', { pedido: 'x'.repeat(41) })))
  })
})

describe('combate', () => {
  const pedido = (autor: string, mais: Record<string, unknown> = {}) => ({ autor, acao: { t: 'passar', autor: 'p-lia' }, estado: 'pendente', motivo: null, em: serverTimestamp(), ...mais })
  const acoes = (uid: string) => collection(por(uid), `${MESA}/acoes`)

  test('a luta completa é só do mestre; a censurada, de todos', async () => {
    await assertSucceeds(setDoc(em('mestre', 'segredos', 'combate'), { luta: { rodada: 1 } }))
    await assertSucceeds(setDoc(em('mestre', 'segredos', 'passo-3'), { luta: '{}' }))
    await assertSucceeds(setDoc(em('mestre', 'publico', 'combate'), { luta: { rodada: 1 } }))
    for (const doc of ['combate', 'passo-3']) {
      await assertFails(getDoc(em('lia', 'segredos', doc)))
      await assertFails(setDoc(em('lia', 'segredos', doc), { luta: {} }))
    }
    await assertFails(getDocs(collection(por('lia'), `${MESA}/segredos`)))
    await assertSucceeds(getDoc(em('lia', 'publico', 'combate')))
    await assertFails(setDoc(em('lia', 'publico', 'combate'), { luta: {} }))
    await assertFails(getDoc(em('estranho', 'publico', 'combate')))
    await assertSucceeds(deleteDoc(em('mestre', 'publico', 'combate')))
  })

  test('o jogador pede em nome próprio, e só o mestre responde', async () => {
    await assertSucceeds(setDoc(em('lia', 'acoes', 'a1'), pedido('lia')))
    await assertFails(setDoc(em('lia', 'acoes', 'a2'), pedido('rui')))
    await assertFails(setDoc(em('lia', 'acoes', 'a3'), pedido('lia', { estado: 'feita' })))
    await assertFails(setDoc(em('lia', 'acoes', 'a4'), pedido('lia', { em: new Date(2020, 1, 1) })))
    await assertFails(setDoc(em('estranho', 'acoes', 'a5'), pedido('estranho')))
    await assertFails(setDoc(em('expulso', 'acoes', 'a6'), pedido('expulso')))
    await assertFails(updateDoc(em('lia', 'acoes', 'a1'), { acao: { t: 'atacar' } }))
    await assertFails(updateDoc(em('mestre', 'acoes', 'a1'), { acao: { t: 'atacar' } })) // nem o mestre troca o pedido
    await assertSucceeds(updateDoc(em('mestre', 'acoes', 'a1'), { estado: 'recusada', motivo: 'Fora da vez.' }))
    await assertSucceeds(deleteDoc(em('mestre', 'acoes', 'a1')))
  })

  test('cada jogador acompanha só os próprios pedidos; o mestre, a fila', async () => {
    await setDoc(em('lia', 'acoes', 'a1'), pedido('lia'))
    await assertSucceeds(getDocs(query(acoes('lia'), where('autor', '==', 'lia'), limit(5))))
    await assertFails(getDocs(query(acoes('rui'), where('autor', '==', 'lia'), limit(5))))
    await assertSucceeds(getDocs(query(acoes('mestre'), where('estado', '==', 'pendente'), limit(20))))
    await assertFails(getDocs(query(acoes('lia'), where('estado', '==', 'pendente'), limit(20))))
  })
})

test('o que não tem regra continua fechado', async () => {
  await assertFails(setDoc(doc(por('mestre'), `${MESA}/qualquer/coisa`), { a: 1 }))
  await assertFails(setDoc(doc(por('mestre'), 'outra/coisa'), { a: 1 }))
})
