import {
  addDoc, collection, deleteDoc, doc, getDoc, increment, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch,
  type DocumentReference, type Firestore, type FirestoreError, type Unsubscribe,
} from 'firebase/firestore'
import { subirDeNivel } from '../conteudo/criar'
import { descansar } from '../regras/descanso'
import type { Personagem } from '../regras/tipos'
import { gerarChave, gerarCodigo } from './codigo'
import { ligar } from './firebase'
import type { Lancamento } from './lancamento'
import type { Jogador, Mesa, PersonagemDaMesa, Registro } from './tipos'

const NO_REGISTRO = 50
/** Mensagem pronta para a tela. */
export class Falha extends Error {}

const semPermissao = (e: unknown) => (e as FirestoreError)?.code === 'permission-denied'
const raiz = (db: Firestore, codigo: string) => doc(db, 'mesas', codigo)
const em = (db: Firestore, codigo: string, ...resto: [string, ...string[]]) => doc(db, 'mesas', codigo, ...resto)

// ---------- Entrar ----------

export async function criarMesa(nome: string): Promise<string> {
  const { db, uid } = await ligar()
  for (let i = 0; i < 5; i++) {
    const codigo = gerarCodigo()
    if ((await getDoc(raiz(db, codigo))).exists()) continue
    const chave = gerarChave()
    const lote = writeBatch(db)
    lote.set(raiz(db, codigo), { nome: nome.trim(), criador: uid, trancada: false, criadaEm: serverTimestamp() })
    lote.set(em(db, codigo, 'segredos', 'chave'), { valor: chave })
    lote.set(em(db, codigo, 'mestres', uid), { chave })
    await lote.commit()
    return codigo
  }
  throw new Falha('Não consegui criar a mesa. Tente de novo.')
}

export async function entrar(codigo: string, nome: string): Promise<void> {
  const { db, uid } = await ligar()
  try {
    await setDoc(em(db, codigo, 'jogadores', uid), { nome: nome.trim(), removido: false, entrouEm: serverTimestamp() })
  } catch (e) {
    if (!semPermissao(e)) throw e
    throw new Falha('A mesa está trancada. Peça ao mestre para abrir.')
  }
}

export async function assumirMestre(codigo: string, chave: string): Promise<void> {
  const { db, uid } = await ligar()
  try {
    await setDoc(em(db, codigo, 'mestres', uid), { chave })
  } catch (e) {
    if (!semPermissao(e)) throw e
    throw new Falha('Essa chave não é desta mesa. Confira as letras.')
  }
}

// ---------- Acompanhar ao vivo ----------

/** Acompanha a mesa e avisa a cada mudança. Devolve a função que para de acompanhar. */
export function acompanhar(codigo: string, aoMudar: (m: Mesa) => void): () => void {
  let vivo = true
  const paradas: Unsubscribe[] = []
  const daMesa: Unsubscribe[] = []

  let dados: { nome: string; trancada: boolean } | null | undefined
  let mestre: boolean | undefined
  let jogador: { removido: boolean } | null | undefined
  let chave: string | null = null
  let jogadores: Jogador[] | undefined
  let personagens: PersonagemDaMesa[] | undefined
  let registro: Registro[] | undefined
  let erro: string | undefined

  const fechar = () => {
    for (const p of daMesa.splice(0)) p()
    jogadores = personagens = registro = undefined
    erro = undefined
  }

  const comecar = async () => {
    const { db, uid } = await ligar()
    if (!vivo) return

    const publicar = () => {
      if (!vivo) return
      if (dados === undefined || mestre === undefined || jogador === undefined) return aoMudar({ estado: 'carregando' })
      if (dados === null) return aoMudar({ estado: 'inexistente' })
      if (!mestre && jogador?.removido) {
        fechar()
        return aoMudar({ estado: 'removido', nome: dados.nome })
      }
      if (!mestre && !jogador) return aoMudar({ estado: 'fora', ...dados })
      if (!daMesa.length) abrir()
      if (erro) return aoMudar({ estado: 'erro', motivo: erro })
      aoMudar({
        estado: 'dentro', codigo, uid, papel: mestre ? 'mestre' : 'jogador', ...dados, chave,
        jogadores: jogadores ?? [], personagens: personagens ?? [], registro: registro ?? [],
        completa: !!(jogadores && personagens && registro),
      })
    }

    const falhou = (e: FirestoreError) => {
      // Quem acabou de ser removido também cai aqui, e o próprio registro dele explica o motivo em seguida.
      const semAcesso = semPermissao(e)
      if (!semAcesso) console.error(e)
      erro = semAcesso ? 'Você não tem mais acesso a esta mesa.' : 'A conexão com a mesa caiu. Recarregue a página.'
      setTimeout(publicar, 500)
    }

    const abrir = () => {
      daMesa.push(
        onSnapshot(collection(db, 'mesas', codigo, 'jogadores'), (s) => {
          jogadores = s.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Jogador, 'uid'>) })).sort((a, b) => a.nome.localeCompare(b.nome))
          publicar()
        }, falhou),
        onSnapshot(collection(db, 'mesas', codigo, 'personagens'), (s) => {
          personagens = s.docs.map((d) => ({ ...(d.data() as Omit<PersonagemDaMesa, 'id'>), id: d.id })).sort((a, b) => a.nome.localeCompare(b.nome))
          publicar()
        }, falhou),
        onSnapshot(query(collection(db, 'mesas', codigo, 'registro'), orderBy('em', 'desc'), limit(NO_REGISTRO)), (s) => {
          registro = s.docs.map((d) => {
            const r = d.data({ serverTimestamps: 'estimate' })
            return { ...(r as Omit<Registro, 'id' | 'em'>), id: d.id, em: r.em?.toDate() ?? new Date() }
          })
          publicar()
        }, falhou),
      )
      if (mestre) {
        getDoc(em(db, codigo, 'segredos', 'chave')).then((d) => {
          chave = d.data()?.valor ?? null
          publicar()
        }, falhou)
      }
    }

    // Só vale o que o servidor confirmou: ler a mesa antes de a entrada ser gravada seria recusado.
    const confirmado = (ref: DocumentReference, usar: (d: Record<string, unknown> | null) => void) =>
      paradas.push(
        onSnapshot(ref, { includeMetadataChanges: true }, (s) => {
          if (s.metadata.hasPendingWrites && ref.id === uid) return
          if (!s.exists() && s.metadata.fromCache) return
          usar(s.exists() ? s.data() : null)
          publicar()
        }, falhou),
      )
    aoMudar({ estado: 'carregando' })
    confirmado(raiz(db, codigo), (d) => (dados = d && { nome: d.nome as string, trancada: d.trancada as boolean }))
    confirmado(em(db, codigo, 'mestres', uid), (d) => {
      if (d && mestre === false) fechar() // virou mestre agora: abre de novo, com a chave
      mestre = !!d
    })
    confirmado(em(db, codigo, 'jogadores', uid), (d) => (jogador = d && { removido: d.removido as boolean }))
  }

  comecar().catch((e) => {
    console.error(e)
    if (vivo) aoMudar({ estado: 'erro', motivo: 'Não consegui falar com o servidor. Confira a internet e recarregue.' })
  })
  return () => {
    vivo = false
    for (const p of paradas) p()
    fechar()
  }
}

// ---------- Mexer ----------

/** Gravações que não travam a tela: aparecem na hora, e se o servidor recusar a pessoa é avisada. */
function gravar(fazer: (db: Firestore, uid: string) => Promise<unknown>) {
  ligar()
    .then(({ db, uid }) => fazer(db, uid))
    .catch((e) => {
      console.error(e)
      dispatchEvent(new CustomEvent('guilda:falha', { detail: 'Isso não foi salvo. Tente de novo.' }))
    })
}

const limpo = ({ id: _id, ...p }: PersonagemDaMesa) => p

export async function escolherHeroi(codigo: string, p: Personagem): Promise<void> {
  const { db, uid } = await ligar()
  await addDoc(collection(db, 'mesas', codigo, 'personagens'), { ...p, dono: uid })
}

export const mudarHeroi = (codigo: string, id: string, mudanca: Partial<Pick<Personagem, 'espacos' | 'usos' | 'pocoes' | 'pv' | 'historia'>>) =>
  gravar((db) => updateDoc(em(db, codigo, 'personagens', id), mudanca))

/** Soma na vida. Assim o toque do jogador e o do mestre, ao mesmo tempo, contam os dois. */
export const somarVida = (codigo: string, id: string, quanto: number) =>
  gravar((db) => updateDoc(em(db, codigo, 'personagens', id), { pv: increment(quanto) }))

export const registrar = (codigo: string, nome: string, l: Lancamento) =>
  gravar((db, uid) => addDoc(collection(db, 'mesas', codigo, 'registro'), { ...l, autor: uid, nome, em: serverTimestamp() }))

const avisar = (codigo: string, titulo: string) => registrar(codigo, 'Mestre', { tipo: 'aviso', titulo, texto: '', valor: null, d20: [], destaque: null })

function mudarTodos(codigo: string, grupo: PersonagemDaMesa[], mudar: (p: PersonagemDaMesa) => Personagem) {
  gravar((db) => {
    const lote = writeBatch(db)
    for (const p of grupo) lote.set(em(db, codigo, 'personagens', p.id), { ...limpo({ ...p, ...mudar(p) }) })
    return lote.commit()
  })
}

export function descansarTodos(codigo: string, grupo: PersonagemDaMesa[], tipo: 'curto' | 'longo') {
  mudarTodos(codigo, grupo, (p) => descansar(p, tipo))
  avisar(codigo, tipo === 'curto' ? 'O grupo fez um descanso curto.' : 'O grupo dormiu e acordou recuperado.')
}

export function subirTodos(codigo: string, grupo: PersonagemDaMesa[]) {
  mudarTodos(codigo, grupo, subirDeNivel)
  avisar(codigo, 'O grupo subiu de nível!')
}

export const entregar = (codigo: string, id: string, dono: string | null) => gravar((db) => updateDoc(em(db, codigo, 'personagens', id), { dono }))
export const apagarHeroi = (codigo: string, id: string) => gravar((db) => deleteDoc(em(db, codigo, 'personagens', id)))
export const remover = (codigo: string, uid: string, removido: boolean) => gravar((db) => updateDoc(em(db, codigo, 'jogadores', uid), { removido }))
export const trancar = (codigo: string, trancada: boolean) => gravar((db) => updateDoc(raiz(db, codigo), { trancada }))
