import { useState, type FormEvent } from 'react'
import { LUGARES, type IdDeLugar } from '../../../conteudo/aventura/lugares'
import { NOME_DO_ATRIBUTO, PERICIAS } from '../../../conteudo/pericias'
import { abrirVotacao, irParaCena, pedirTeste } from '../../../mesa/mesa'
import type { MesaAberta, Teste } from '../../../mesa/tipos'
import type { Vantagem } from '../../../regras/dados'
import { Janela } from '../pecas'

const DIFICULDADES = [[8, 'Muito fácil'], [10, 'Fácil'], [12, 'Comum'], [15, 'Difícil'], [18, 'Muito difícil']] as const

const TESTES: [string, [string, Teste][]][] = [
  ['Perícias', Object.entries(PERICIAS).map(([id, p]) => [p.nome, { de: 'pericia', id } as Teste])],
  ['Atributos', Object.entries(NOME_DO_ATRIBUTO).map(([id, n]) => [n, { de: 'atributo', id } as Teste])],
  ['Resistências', Object.entries(NOME_DO_ATRIBUTO).map(([id, n]) => [`Resistência de ${n}`, { de: 'resistencia', id } as Teste])],
]
const chave = (t: Teste) => `${t.de}:${t.id}`

/** Confirma um teste da cena, ou monta um na hora. */
export function PedirTeste({ mesa, sugestao, aoFechar }: { mesa: MesaAberta; sugestao?: { titulo: string; teste: Teste; cd: number }; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(sugestao?.titulo ?? '')
  const [teste, setTeste] = useState<Teste>(sugestao?.teste ?? { de: 'pericia', id: 'percepcao' })
  const [cd, setCd] = useState(sugestao?.cd ?? 12)
  // Guarda só quem foi desmarcado: um herói que chega com a janela aberta já entra no pedido.
  const [fora, setFora] = useState<string[]>([])
  const para = mesa.personagens.map((p) => p.id).filter((id) => !fora.includes(id))
  const [vantagem, setVantagem] = useState<Vantagem>('normal')
  const [mostrarCd, setMostrarCd] = useState(false)
  const dificuldades = DIFICULDADES.some(([n]) => n === cd) ? [...DIFICULDADES] : [...DIFICULDADES, [cd, 'Da cena'] as const].sort((a, b) => a[0] - b[0])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    pedirTeste(mesa, { titulo: titulo.trim() || 'O mestre pede um teste', teste, para, cd, mostrarCd, vantagem })
    aoFechar()
  }
  return (
    <Janela titulo="Pedir um teste" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={enviar}>
        <label className="campo">O que eles tentam<input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} placeholder="Ouvir atrás da porta" /></label>
        <label className="campo">
          Teste
          <select value={chave(teste)} onChange={(e) => setTeste(TESTES.flatMap(([, l]) => l).find(([, t]) => chave(t) === e.target.value)![1])}>
            {TESTES.map(([grupo, l]) => <optgroup key={grupo} label={grupo}>{l.map(([n, t]) => <option key={chave(t)} value={chave(t)}>{n}</option>)}</optgroup>)}
          </select>
        </label>
        <label className="campo">
          Dificuldade
          <select value={cd} onChange={(e) => setCd(Number(e.target.value))}>{dificuldades.map(([n, nome]) => <option key={n} value={n}>{n}, {nome.toLowerCase()}</option>)}</select>
        </label>
        <fieldset>
          <legend>Quem rola</legend>
          {mesa.personagens.map((p) => (
            <label className="marca" key={p.id}>
              <input type="checkbox" checked={para.includes(p.id)} onChange={(e) => setFora(e.target.checked ? fora.filter((x) => x !== p.id) : [...fora, p.id])} /> {p.nome}
            </label>
          ))}
        </fieldset>
        <label className="campo">
          Situação
          <select value={vantagem} onChange={(e) => setVantagem(e.target.value as Vantagem)}>
            <option value="normal">Normal</option>
            <option value="vantagem">Algo ajuda: com vantagem</option>
            <option value="desvantagem">Algo atrapalha: com desvantagem</option>
          </select>
        </label>
        <label className="marca"><input type="checkbox" checked={mostrarCd} onChange={(e) => setMostrarCd(e.target.checked)} /> Mostrar a dificuldade aos jogadores</label>
        <button className="forte grande" disabled={!para.length}>Pedir</button>
      </form>
    </Janela>
  )
}

export function NovaVotacao({ mesa, aoFechar }: { mesa: MesaAberta; aoFechar: () => void }) {
  const [pergunta, setPergunta] = useState('')
  const [opcoes, setOpcoes] = useState(['', '', '', ''])
  const cheias = opcoes.map((o) => o.trim()).filter(Boolean)
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    abrirVotacao(mesa, pergunta.trim(), cheias.map((texto, i) => ({ id: `o${i + 1}`, texto })))
    aoFechar()
  }
  return (
    <Janela titulo="Abrir uma votação" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={enviar}>
        <label className="campo">Pergunta<input value={pergunta} onChange={(e) => setPergunta(e.target.value)} maxLength={100} required placeholder="O que vocês fazem?" /></label>
        {opcoes.map((o, i) => (
          <label className="campo" key={i}>
            Opção {i + 1}{i > 1 && ' (se quiser)'}
            <input value={o} onChange={(e) => setOpcoes(opcoes.map((x, j) => (j === i ? e.target.value : x)))} maxLength={80} />
          </label>
        ))}
        <button className="forte grande" disabled={!pergunta.trim() || cheias.length < 2}>Abrir votação</button>
      </form>
    </Janela>
  )
}

/** Um lugar inventado na hora, para quando o grupo sai do roteiro. */
export function CenaLivre({ mesa, aoFechar }: { mesa: MesaAberta; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState('')
  const [objetivo, setObjetivo] = useState('')
  const [lugar, setLugar] = useState<IdDeLugar>('trilha')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    irParaCena(mesa, { id: 'livre', titulo: titulo.trim(), lugar, objetivo: objetivo.trim() })
    aoFechar()
  }
  return (
    <Janela titulo="Cena livre" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={enviar}>
        <p>Saíram do roteiro? Crie um lugar e volte à história quando quiser.</p>
        <label className="campo">Nome do lugar<input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={60} required placeholder="Casa do moleiro" /></label>
        <label className="campo">Ilustração<select value={lugar} onChange={(e) => setLugar(e.target.value as IdDeLugar)}>{Object.entries(LUGARES).map(([id, l]) => <option key={id} value={id}>{l.nome}</option>)}</select></label>
        <label className="campo">O que os jogadores leem<input value={objetivo} onChange={(e) => setObjetivo(e.target.value)} maxLength={90} placeholder="Descubram por que ele se trancou." /></label>
        <button className="forte grande" disabled={!titulo.trim()}>Levar o grupo para lá</button>
      </form>
    </Janela>
  )
}
