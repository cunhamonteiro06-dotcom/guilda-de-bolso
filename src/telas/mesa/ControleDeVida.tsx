import { useEffect, useRef, useState } from 'react'
import { somarVida } from '../../mesa/mesa'
import { Vida } from './pecas'

const ESPERA = 400 // junta toques seguidos em uma gravação só

/** Vida com − e +. Conta cada toque na hora e nunca passa de 0 nem do máximo. */
export function ControleDeVida({ codigo, id, pv, max, nome }: { codigo: string; id: string; pv: number; max: number; nome: string }) {
  const [pendente, setPendente] = useState(0)
  const soma = useRef(0)
  const base = useRef(pv)
  base.current = pv
  const relogio = useRef(0)
  const limitar = (n: number) => Math.max(0, Math.min(max, n))

  const gravar = () => {
    clearTimeout(relogio.current)
    const quanto = limitar(base.current + soma.current) - base.current
    soma.current = 0
    setPendente(0)
    if (quanto) somarVida(codigo, id, quanto)
  }
  const gravarAgora = useRef(gravar)
  gravarAgora.current = gravar
  // Trocar de aba no meio de uma sequência de toques não pode perder os toques.
  useEffect(() => () => gravarAgora.current(), [])

  const tocar = (n: number) => {
    soma.current = limitar(base.current + soma.current + n) - base.current
    setPendente(soma.current)
    clearTimeout(relogio.current)
    relogio.current = window.setTimeout(() => gravarAgora.current(), ESPERA)
  }

  const agora = limitar(pv + pendente)
  return (
    <div className="controle-de-vida" role="group" aria-label={`Vida de ${nome}`}>
      <button onClick={() => tocar(-5)} disabled={agora === 0} aria-label="Perder 5 de vida">−5</button>
      <button onClick={() => tocar(-1)} disabled={agora === 0} aria-label="Perder 1 de vida">−1</button>
      <Vida pv={agora} max={max} />
      <button onClick={() => tocar(1)} disabled={agora === max} aria-label="Ganhar 1 de vida">+1</button>
      <button onClick={() => tocar(5)} disabled={agora === max} aria-label="Ganhar 5 de vida">+5</button>
    </div>
  )
}
