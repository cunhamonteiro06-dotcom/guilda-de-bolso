import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LICOES } from '../../conteudo/guia'
import { ProvedorDeRolagem } from '../mesa/Rolagem'
import './guia.css'
import { TREINOS } from './licoes'
import { lerProgresso, salvarProgresso, type Progresso } from './progresso'

/**
 * Ensina a jogar com a mão na massa. Na primeira vez as lições abrem em ordem, cada uma depois do
 * treino da anterior. Quem já terminou consulta qualquer uma. Nada daqui vai para a mesa.
 */
export function Guia({ sair, aviso, aoTerminar }: { sair: ReactNode; aviso?: ReactNode; aoTerminar: () => void }) {
  const [p, setP] = useState(lerProgresso)
  const [livre] = useState(p.pronto)
  const [i, setI] = useState(() => (livre ? 0 : Math.max(0, LICOES.findIndex((l) => l.id === p.licao))))
  const titulo = useRef<HTMLHeadingElement>(null)
  const licao = LICOES[i]!
  const Treino = TREINOS[licao.id]
  const feita = (n: number) => livre || p.treinadas.includes(LICOES[n]!.id)
  const ultima = i === LICOES.length - 1

  const mudar = (novo: Partial<Progresso>) => {
    const q = { ...p, ...novo }
    setP(q)
    salvarProgresso(q)
  }
  const abrir = (n: number) => {
    setI(n)
    mudar({ licao: LICOES[n]!.id })
  }
  const terminar = () => {
    mudar({ pronto: true })
    aoTerminar()
  }

  // Ao trocar de lição, volta ao topo e conta para o leitor de tela onde estamos.
  useEffect(() => {
    scrollTo(0, 0)
    titulo.current?.focus({ preventScroll: true })
  }, [i])

  return (
    <ProvedorDeRolagem aoRolar={() => {}}>
      <main className="mesa guia">
        {sair}
        {aviso}
        <nav aria-label="Lições">
          <ol>
            {LICOES.map((l, n) => (
              <li key={l.id}>
                <button aria-label={`Lição ${n + 1}: ${l.titulo}`} aria-current={n === i ? 'step' : undefined} disabled={n > 0 && !feita(n - 1)} data-feita={feita(n) || undefined} onClick={() => abrir(n)}>{n + 1}</button>
              </li>
            ))}
          </ol>
        </nav>
        <h1 ref={titulo} tabIndex={-1}><small>Lição {i + 1} de {LICOES.length}</small> {licao.titulo}</h1>
        {licao.texto.map((t) => <p key={t}>{t}</p>)}
        <Treino key={licao.id} aoTreinar={() => feita(i) || mudar({ treinadas: [...p.treinadas, licao.id] })} />
        <footer>
          {!feita(i) && <p className="explica" id="falta-treino">Faça o treino para avançar.</p>}
          <div className="linha">
            {i > 0 && <button onClick={() => abrir(i - 1)}>Voltar</button>}
            {!ultima && <button className="forte" disabled={!feita(i)} aria-describedby={feita(i) ? undefined : 'falta-treino'} onClick={() => abrir(i + 1)}>Avançar</button>}
            {ultima && !livre && <button className="forte" disabled={!feita(i)} aria-describedby={feita(i) ? undefined : 'falta-treino'} onClick={terminar}>Pronto para a aventura</button>}
          </div>
        </footer>
      </main>
    </ProvedorDeRolagem>
  )
}

/** O guia fora da mesa, para aprender antes do dia do jogo. */
export default function GuiaAvulso() {
  const [terminou, setTerminou] = useState(false)
  if (!terminou) return <Guia sair={<a className="voltar" href="#/">Voltar ao início</a>} aoTerminar={() => setTerminou(true)} />
  return (
    <main className="mesa porta">
      <div role="status">
        <h1>Você já sabe jogar</h1>
        <p>O gato está salvo. Quando o mestre mandar o link da mesa, é só entrar e escolher seu herói.</p>
      </div>
      <a className="botao forte" href="#/">Ir para o início</a>
    </main>
  )
}
