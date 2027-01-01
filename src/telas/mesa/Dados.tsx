import { useState } from 'react'
import { useRolar } from './Rolagem'

const LADOS = [4, 6, 8, 10, 12, 20, 100]

/** Dados soltos, para qualquer coisa que o mestre pedir. */
export function Dados() {
  const rolar = useRolar()
  const [qtd, setQtd] = useState(1)
  const [bonus, setBonus] = useState(0)
  const montar = (lados: number) => `${qtd}d${lados}${bonus ? (bonus > 0 ? `+${bonus}` : bonus) : ''}`
  return (
    <section>
      <h2>Dados</h2>
      <div className="ajustes">
        <Contador nome="Quantos" valor={qtd} min={1} max={10} aoMudar={setQtd} />
        <Contador nome="Bônus" valor={bonus} min={-10} max={20} aoMudar={setBonus} />
      </div>
      <div className="dados">
        {LADOS.map((l) => (
          <button
            key={l} aria-label={`Rolar ${montar(l)}`}
            onClick={() => (l === 20 && qtd === 1 ? rolar({ de: 'd20', titulo: 'Dado de 20', bonus, tipo: 'livre' }) : rolar({ de: 'dados', titulo: montar(l), dados: montar(l) }))}
          >
            d{l}
          </button>
        ))}
      </div>
    </section>
  )
}

export function Contador({ nome, valor, min, max, aoMudar }: { nome: string; valor: number; min: number; max: number; aoMudar: (n: number) => void }) {
  return (
    <div className="contador" role="group" aria-label={nome}>
      <span>{nome}</span>
      <button aria-label={`Diminuir ${nome}`} disabled={valor <= min} onClick={() => aoMudar(valor - 1)}>−</button>
      <output>{valor}</output>
      <button aria-label={`Aumentar ${nome}`} disabled={valor >= max} onClick={() => aoMudar(valor + 1)}>+</button>
    </div>
  )
}
