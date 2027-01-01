import { useEffect, useState } from 'react'
import { mudarHeroi } from '../../mesa/mesa'
import { Vida } from './pecas'

/** Vida com − e +. Cada toque é gravado na hora e nunca passa de 0 nem do máximo. */
export function ControleDeVida({ codigo, id, pv, max, nome }: { codigo: string; id: string; pv: number; max: number; nome: string }) {
  // Para onde a vida vai depois dos toques que ainda não voltaram do banco.
  const [alvo, setAlvo] = useState<number | null>(null)
  useEffect(() => {
    if (alvo === null) return
    if (alvo === pv) return setAlvo(null)
    // Outra pessoa mexeu junto: depois de um instante, vale o que está no banco.
    const desistir = setTimeout(() => setAlvo(null), 1500)
    return () => clearTimeout(desistir)
  }, [alvo, pv])

  const agora = alvo ?? pv
  const tocar = (n: number) => {
    const novo = Math.max(0, Math.min(max, agora + n))
    if (novo === agora) return
    setAlvo(novo)
    mudarHeroi(codigo, id, { pv: novo })
  }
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
