import { addDoc, collection, getDocs, limit, query, runTransaction, serverTimestamp, writeBatch, type Firestore, type Transaction } from 'firebase/firestore'
import type { IdDeLugar } from '../conteudo/aventura/lugares'
import type { Ajuste } from '../regras/ajustes'
import type { Acao, Combate } from '../regras/combate-tipos'
import { encerrar, type PlanoDeLuta } from '../regras/luta'
import { abrirLuta, desfazer, julgarAcao, julgarAjuste, julgarPedido, mudancasDosHerois, type LutaGuardada, type Veredito } from './arbitro'
import { ligar } from './firebase'
import { avisar, em, gravar } from './mesa'
import type { MesaAberta, PedidoDeAcao, PersonagemDaMesa } from './tipos'

const GUARDAR_PASSOS = 8
const SUMIU = 'A luta já acabou.'

// ---------- Jogador ----------

/** Pede ao aparelho do mestre para fazer uma ação. */
export const pedir = (codigo: string, acao: Acao) =>
  gravar((db, uid) => addDoc(collection(db, 'mesas', codigo, 'acoes'), { autor: uid, acao, estado: 'pendente', motivo: null, em: serverTimestamp() }))

// ---------- Mestre ----------

export function comecarLuta({ codigo, personagens }: MesaAberta, lugar: IdDeLugar, inimigos: PlanoDeLuta['inimigos']) {
  const { guardada, publica } = abrirLuta({ lugar, grupo: personagens, inimigos })
  gravar((db) => {
    const lote = writeBatch(db)
    lote.set(em(db, codigo, 'segredos', 'combate'), guardada)
    lote.set(em(db, codigo, 'publico', 'combate'), publica)
    return lote.commit()
  })
  avisar(codigo, 'Começou uma luta!')
}

type Mudanca = Pick<Extract<Veredito, { ok: true }>, 'guardada' | 'publica'>

function gravarLuta(db: Firestore, t: Transaction, codigo: string, fichas: PersonagemDaMesa[], antes: Combate, { guardada, publica }: Mudanca) {
  t.set(em(db, codigo, 'segredos', 'combate'), guardada)
  t.set(em(db, codigo, 'publico', 'combate'), publica)
  for (const { id, ...campos } of mudancasDosHerois(fichas, antes, guardada.luta)) t.update(em(db, codigo, 'personagens', id), campos)
}

/**
 * Muda a luta em uma transação: lê a situação atual, decide e grava tudo junto. Com dois aparelhos
 * do mestre abertos, ou com um pedido repetido, a mudança acontece uma vez só.
 * Devolve o motivo se a mudança foi recusada.
 */
async function mudar(
  codigo: string,
  grupo: PersonagemDaMesa[],
  decidir: (g: LutaGuardada) => Veredito,
  pedido?: PedidoDeAcao,
): Promise<string | null> {
  const { db } = await ligar()
  return runTransaction(db, async (t) => {
    const fila = pedido && em(db, codigo, 'acoes', pedido.id)
    if (fila && (await t.get(fila)).data()?.estado !== 'pendente') return null // outro aparelho já cuidou
    const completa = em(db, codigo, 'segredos', 'combate')
    const g = (await t.get(completa)).data() as LutaGuardada | undefined
    const v: Veredito = g ? decidir(g) : { ok: false, motivo: SUMIU }
    if (!v.ok) {
      if (fila) t.update(fila, { estado: 'recusada', motivo: v.motivo })
      return v.motivo
    }
    t.set(em(db, codigo, 'segredos', `passo-${g!.passo % GUARDAR_PASSOS}`), { passo: g!.passo, luta: JSON.stringify(g!.luta) })
    gravarLuta(db, t, codigo, grupo, g!.luta, v)
    if (fila) t.delete(fila)
    return null
  })
}

export const agir = ({ codigo, personagens }: MesaAberta, acao: Acao) => mudar(codigo, personagens, (g) => julgarAcao(g, acao))
export const ajustarLuta = ({ codigo, personagens }: MesaAberta, a: Ajuste) => mudar(codigo, personagens, (g) => julgarAjuste(g, a))
export const atender = ({ codigo, personagens }: MesaAberta, p: PedidoDeAcao) => mudar(codigo, personagens, (g) => julgarPedido(g, p, personagens), p)

/** Volta uma situação. Dá para desfazer as últimas 8. */
export async function desfazerLuta({ codigo, personagens }: MesaAberta): Promise<string | null> {
  const { db } = await ligar()
  return runTransaction(db, async (t) => {
    const g = (await t.get(em(db, codigo, 'segredos', 'combate'))).data() as LutaGuardada | undefined
    if (!g) return SUMIU
    const anterior = (await t.get(em(db, codigo, 'segredos', `passo-${(g.passo - 1 + GUARDAR_PASSOS) % GUARDAR_PASSOS}`))).data()
    if (!anterior || anterior.passo !== g.passo - 1) return 'Não há mais o que desfazer.'
    gravarLuta(db, t, codigo, personagens, g.luta, desfazer(g, JSON.parse(anterior.luta) as Combate))
    return null
  })
}

/** Fecha a luta e leva para as fichas o que sobrou dela. */
export async function encerrarLuta({ codigo, personagens, lutaCompleta }: MesaAberta) {
  if (!lutaCompleta) return
  const { luta } = lutaCompleta
  const { db } = await ligar()
  const fila = await getDocs(query(collection(db, 'mesas', codigo, 'acoes'), limit(200)))
  const lote = writeBatch(db)
  for (const p of personagens) {
    const c = luta.combatentes[p.id]
    if (!c) continue
    const { pv, espacos, usos, pocoes } = encerrar(p, c, luta.fim)
    lote.update(em(db, codigo, 'personagens', p.id), { pv, espacos, usos, pocoes })
  }
  for (const d of fila.docs) lote.delete(d.ref)
  for (const pasta of ['segredos', 'publico']) lote.delete(em(db, codigo, pasta, 'combate'))
  await lote.commit()
  avisar(codigo, luta.fim === 'herois' ? 'O grupo venceu a luta!' : luta.fim === 'monstros' ? 'O grupo foi derrotado.' : 'A luta terminou.')
}
