import {
  addDoc, collection, deleteDoc, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
  type DocumentReference, type Firestore, type FirestoreError, type Unsubscribe,
} from 'firebase/firestore'
import { subirDeNivel } from '../conteudo/criar'
import { descansar } from '../regras/descanso'
import type { Personagem } from '../regras/tipos'
import { gerarChave, gerarCodigo } from './codigo'
import { ligacao, ligar } from './firebase'
import type { Lancamento } from './lancamento'
import type { LutaGuardada, LutaPublica } from './arbitro'
import type { Agora, Historia, Jogador, Mesa, MesaAberta, PedidoDeAcao, PersonagemDaMesa, Registro, Teste, Voto } from './tipos'
import type { CenaDaAventura } from '../conteudo/aventura/tipos'
import type { Vantagem } from '../regras/dados'

const NO_REGISTRO = 50
const NADA_AGORA: Agora = { cena: null, pedido: null, votacao: null }
const SEM_HISTORIA: Historia = { cena: null, vistas: [], escolhas: {}, cd: null, notas: '' }
/** Mensagem pronta para a tela. */
export class Falha extends Error {}

const semPermissao = (e: unknown) => (e as FirestoreError)?.code === 'permission-denied'
const raiz = (db: Firestore, codigo: string) => doc(db, 'mesas', codigo)
export const em = (db: Firestore, codigo: string, ...resto: [string, ...string[]]) => doc(db, 'mesas', codigo, ...resto)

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
  let agora: Agora | undefined
  let votos: Voto[] = []
  let historia = SEM_HISTORIA
  let temHistoria = true
  let luta: LutaPublica | null | undefined
  let lutaCompleta: LutaGuardada | null = null
  let pedidos: PedidoDeAcao[] = []
  let temLuta = true
  let erro: string | undefined

  const fechar = () => {
    for (const p of daMesa.splice(0)) p()
    jogadores = personagens = registro = agora = undefined
    votos = []
    historia = SEM_HISTORIA
    temHistoria = true
    luta = undefined
    lutaCompleta = null
    pedidos = []
    temLuta = true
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
        agora: agora ?? NADA_AGORA, votos, historia, temHistoria,
        luta: luta ?? null, lutaCompleta, pedidos, temLuta,
        completa: !!(jogadores && personagens && registro && agora && luta !== undefined),
      })
    }

    const falhou = (e: FirestoreError) => {
      // Quem acabou de ser removido também cai aqui, e o próprio registro dele explica o motivo em seguida.
      const semAcesso = semPermissao(e)
      if (!semAcesso) console.error(e)
      erro = semAcesso ? 'Você não tem mais acesso a esta mesa.' : 'A conexão com a mesa caiu. Recarregue a página.'
      setTimeout(publicar, 500)
    }

    // As regras do banco são coladas à mão no Firebase. Se ainda forem as antigas, a mesa segue sem a história.
    const semRegras = (e: FirestoreError) => {
      if (!semPermissao(e)) return falhou(e)
      temHistoria = false
      agora = NADA_AGORA
      publicar()
    }

    const semRegrasDeLuta = (e: FirestoreError) => {
      if (!semPermissao(e)) return falhou(e)
      temLuta = false
      luta = null
      publicar()
    }

    const abrir = () => {
      const acoes = collection(db, 'mesas', codigo, 'acoes')
      daMesa.push(
        onSnapshot(em(db, codigo, 'publico', 'combate'), (s) => {
          luta = s.exists() ? (s.data() as LutaPublica) : null
          publicar()
        }, semRegrasDeLuta),
        onSnapshot(query(acoes, mestre ? where('estado', '==', 'pendente') : where('autor', '==', uid), limit(30)), (s) => {
          // Na ordem em que foram pedidos. O que ainda não tem hora acabou de sair deste aparelho.
          const hora = (d: (typeof s.docs)[number]) => d.data().em?.toMillis() ?? Infinity
          pedidos = [...s.docs].sort((a, b) => hora(a) - hora(b)).map((d) => ({ ...(d.data() as Omit<PedidoDeAcao, 'id'>), id: d.id }))
          publicar()
        }, semRegrasDeLuta),
        onSnapshot(em(db, codigo, 'publico', 'agora'), (s) => {
          // Sem documento, a história ainda não começou. Se for só o aparelho atrasado, o servidor corrige em seguida.
          agora = s.exists() ? (s.data() as Agora) : NADA_AGORA
          publicar()
        }, semRegras),
        onSnapshot(collection(db, 'mesas', codigo, 'votos'), (s) => {
          votos = s.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Voto, 'uid'>) }))
          publicar()
        }, semRegras),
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
        daMesa.push(onSnapshot(em(db, codigo, 'segredos', 'historia'), (s) => {
          historia = s.exists() ? (s.data() as Historia) : SEM_HISTORIA
          publicar()
        }, semRegras), onSnapshot(em(db, codigo, 'segredos', 'combate'), (s) => {
          lutaCompleta = s.exists() ? (s.data() as LutaGuardada) : null
          publicar()
        }, semRegrasDeLuta))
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
export function gravar(fazer: (db: Firestore, uid: string) => Promise<unknown>) {
  const feito = ligacao ? fazer(ligacao.db, ligacao.uid) : ligar().then(({ db, uid }) => fazer(db, uid))
  feito.catch((e) => {
    console.error(e)
    dispatchEvent(new CustomEvent('guilda:falha', { detail: 'Isso não foi salvo. Tente de novo.' }))
  })
}

const limpo = ({ id: _id, ...p }: PersonagemDaMesa) => p

export async function escolherHeroi(codigo: string, p: Personagem): Promise<void> {
  const { db, uid } = await ligar()
  await addDoc(collection(db, 'mesas', codigo, 'personagens'), { ...p, dono: uid })
}

/**
 * Grava sempre o valor final, nunca uma soma: quando o sinal cai antes da confirmação, o Firebase
 * envia de novo, e uma soma repetida tiraria a vida duas vezes.
 */
export const mudarHeroi = (codigo: string, id: string, mudanca: Partial<Pick<Personagem, 'espacos' | 'usos' | 'pocoes' | 'pv' | 'historia'>>) =>
  gravar((db) => updateDoc(em(db, codigo, 'personagens', id), mudanca))

/** `pedido` diz a qual teste pedido pelo mestre a rolagem responde. */
export const registrar = (codigo: string, nome: string, l: Lancamento, pedido?: string) =>
  gravar((db, uid) => addDoc(collection(db, 'mesas', codigo, 'registro'), { ...l, autor: uid, nome, em: serverTimestamp(), ...(pedido && { pedido }) }))

export const avisar = (codigo: string, titulo: string) => registrar(codigo, 'Mestre', { tipo: 'aviso', titulo, texto: '', valor: null, d20: [], destaque: null })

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

// ---------- História (só o mestre) ----------

const novoId = () => gerarCodigo() + gerarCodigo()

/**
 * Muda o que todos veem e o que só o mestre vê, na mesma gravação. Do lado secreto grava só o que
 * mudou: trocar de cena não pode desfazer uma nota escrita neste instante em outro aparelho.
 */
function conduzir({ codigo, agora, historia }: MesaAberta, publico: Partial<Agora> | null, secreto: Partial<Historia> = {}) {
  gravar((db) => {
    const lote = writeBatch(db)
    const segredo = em(db, codigo, 'segredos', 'historia')
    if (publico) lote.set(em(db, codigo, 'publico', 'agora'), { ...agora, ...publico })
    if (historia === SEM_HISTORIA) lote.set(segredo, { ...SEM_HISTORIA, ...secreto })
    else lote.update(segredo, secreto)
    return lote.commit()
  })
}

/** Leva o grupo a uma cena. O que estava aberto na anterior se encerra. */
export function irParaCena(mesa: MesaAberta, { id, titulo, lugar, objetivo }: Pick<CenaDaAventura, 'id' | 'titulo' | 'lugar' | 'objetivo'>) {
  conduzir(mesa, { cena: { id, titulo, lugar, objetivo }, pedido: null, votacao: null }, { cena: id, vistas: [...new Set([...mesa.historia.vistas, id])], cd: null })
  avisar(mesa.codigo, titulo)
}

export interface NovoPedido {
  titulo: string
  teste: Teste
  para: string[]
  cd: number
  mostrarCd: boolean
  vantagem: Vantagem
}

export const pedirTeste = (mesa: MesaAberta, { cd, mostrarCd, ...p }: NovoPedido) =>
  conduzir(mesa, { pedido: { id: novoId(), ...p, cd: mostrarCd ? cd : null } }, { cd })

export const encerrarPedido = (mesa: MesaAberta) => conduzir(mesa, { pedido: null }, { cd: null })

export const abrirVotacao = (mesa: MesaAberta, pergunta: string, opcoes: { id: string; texto: string }[]) =>
  conduzir(mesa, { votacao: { id: novoId(), pergunta, opcoes: opcoes.map(({ id, texto }) => ({ id, texto })), aberta: true, vencedora: null } })

export function decidirVotacao(mesa: MesaAberta, vencedora: string) {
  const v = mesa.agora.votacao!
  const cena = mesa.historia.cena
  conduzir(mesa, { votacao: { ...v, aberta: false, vencedora } }, cena ? { escolhas: { ...mesa.historia.escolhas, [cena]: vencedora } } : {})
  avisar(mesa.codigo, `O grupo decidiu: ${v.opcoes.find((o) => o.id === vencedora)!.texto}`)
}

export const tirarVotacao = (mesa: MesaAberta) => conduzir(mesa, { votacao: null })

export const salvarNotas = (mesa: MesaAberta, notas: string) => conduzir(mesa, null, { notas })

export const votar = (codigo: string, votacao: string, opcao: string) => gravar((db, uid) => setDoc(em(db, codigo, 'votos', uid), { votacao, opcao }))
