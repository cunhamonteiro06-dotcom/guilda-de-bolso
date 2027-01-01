import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { lancarD20, lancarDados, type Lancamento, type PedidoDeD20, type PedidoDeDados } from '../../mesa/lancamento'
import { sortear, type Vantagem } from '../../regras/dados'
import { Janela } from './pecas'

/** O que se pode rolar. Um ataque leva junto o dano, para rolar em seguida se acertar. */
export type Pedido =
  | ({ de: 'd20'; dano?: PedidoDeDados; /** id do teste pedido pelo mestre */ responde?: string; aoRolar?: (l: Lancamento) => void } & PedidoDeD20)
  | ({ de: 'dados'; aoRolar?: (l: Lancamento) => void } & PedidoDeDados)

const Contexto = createContext<(p: Pedido) => void>(() => {})
export const useRolar = () => useContext(Contexto)

const GIRO = 650 // tempo do dado rolando, em ms

type AoRolar = (l: Lancamento, escondido: boolean, responde?: string) => void

export function ProvedorDeRolagem({ aoRolar, children }: { aoRolar: AoRolar; children: ReactNode }) {
  const [pedido, setPedido] = useState<{ p: Pedido; n: number } | null>(null)
  const n = useRef(0)
  const abrir = (p: Pedido) => setPedido({ p, n: ++n.current })
  return (
    <Contexto value={abrir}>
      {children}
      {pedido && <JanelaDeRolagem key={pedido.n} pedido={pedido.p} aoRolar={aoRolar} aoFechar={() => setPedido(null)} trocar={abrir} />}
    </Contexto>
  )
}

const MODOS: [Vantagem, string][] = [['desvantagem', 'Desvantagem'], ['normal', 'Normal'], ['vantagem', 'Vantagem']]
export const PodeEsconder = createContext(false)

function JanelaDeRolagem({ pedido, aoRolar, aoFechar, trocar }: {
  pedido: Pedido
  aoRolar: AoRolar
  aoFechar: () => void
  trocar: (p: Pedido) => void
}) {
  const podeEsconder = useContext(PodeEsconder)
  const [vantagem, setVantagem] = useState<Vantagem>(pedido.de === 'd20' ? pedido.vantagem ?? 'normal' : 'normal')
  const [escondido, setEscondido] = useState(false)
  const [resultado, setResultado] = useState<Lancamento | null>(null)
  const [girando, setGirando] = useState(false)
  const [mostrador, setMostrador] = useState('?')
  const relogios = useRef<number[]>([])
  useEffect(() => () => relogios.current.forEach(clearInterval), [])

  const lados = pedido.de === 'd20' ? 20 : Number(/d(\d+)/.exec(pedido.dados)?.[1] ?? 6)

  const rolar = () => {
    const l = pedido.de === 'd20' ? lancarD20({ ...pedido, vantagem }, sortear) : lancarDados(pedido, sortear)
    const mostrar = () => {
      setResultado(l)
      setMostrador(String(pedido.de === 'd20' ? (vantagem === 'desvantagem' ? Math.min(...l.d20) : Math.max(...l.d20)) : l.valor))
      setGirando(false)
      aoRolar(l, escondido, pedido.de === 'd20' ? pedido.responde : undefined)
      pedido.aoRolar?.(l)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return mostrar()
    setGirando(true)
    const gira = window.setInterval(() => setMostrador(String(sortear(lados))), 70)
    const para = window.setTimeout(() => {
      clearInterval(gira)
      mostrar()
    }, GIRO)
    relogios.current = [gira, para]
  }

  return (
    <Janela titulo={pedido.titulo} aoFechar={aoFechar}>
      <div className="dado" data-girando={girando || undefined} data-destaque={resultado?.destaque ?? undefined}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path className="face" d="M50 3 92 27v46L50 97 8 73V27z" />
          <path className="quina" d="M50 3 24 64h52zM8 27l16 37L50 97l26-33 16-37M24 64 8 73M76 64l16 9" />
        </svg>
        <b>{mostrador}</b>
      </div>

      {resultado ? (
        <>
          <p className="total" role="status">
            <span>{resultado.texto}</span>
            {resultado.destaque === 'critico' && <strong>Vinte! Acerto crítico se for um ataque.</strong>}
            {resultado.destaque === 'falha' && <strong>Um! Em um ataque, erra sempre.</strong>}
          </p>
          <div className="linha">
            {pedido.de === 'd20' && pedido.dano && resultado.destaque !== 'falha' && (
              <button className="forte" onClick={() => trocar({ de: 'dados', ...pedido.dano!, critico: resultado.destaque === 'critico' })}>
                {resultado.destaque === 'critico' ? 'Acertou: rolar dano dobrado' : 'Acertou: rolar dano'}
              </button>
            )}
            <button onClick={aoFechar}>Pronto</button>
          </div>
        </>
      ) : (
        <>
          {pedido.de === 'd20' ? (
            <>
              <p className="explica">{pedido.bonus ? <>Um dado de 20 lados, e {pedido.bonus > 0 ? 'soma' : 'tira'} <b>{Math.abs(pedido.bonus)}</b>.</> : 'Um dado de 20 lados, sem bônus.'}</p>
              <div className="modos" role="radiogroup" aria-label="Vantagem">
                {MODOS.map(([v, nome]) => <button key={v} role="radio" aria-checked={vantagem === v} onClick={() => setVantagem(v)} disabled={girando}>{nome}</button>)}
              </div>
            </>
          ) : (
            <p className="explica">{pedido.critico ? <>Crítico: dobro dos dados de <b>{pedido.dados}</b>.</> : <>Vai rolar <b>{pedido.dados}</b>.</>}</p>
          )}
          {podeEsconder && (
            <label className="marca">
              <input type="checkbox" checked={escondido} onChange={(e) => setEscondido(e.target.checked)} /> Rolar escondido dos jogadores
            </label>
          )}
          <button className="forte grande" onClick={rolar} disabled={girando} autoFocus>{girando ? 'Rolando…' : 'Rolar'}</button>
        </>
      )}
    </Janela>
  )
}
