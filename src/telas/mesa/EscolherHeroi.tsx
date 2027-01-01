import { useState, type FormEvent } from 'react'
import { CLASSES, ESPECIES } from '../../conteudo/classes'
import { criarPersonagem, tituloDe } from '../../conteudo/criar'
import { HEROIS, type HeroiPronto } from '../../conteudo/herois'
import { escolherHeroi } from '../../mesa/mesa'
import type { MesaAberta } from '../../mesa/tipos'
import { calcularFicha } from '../../regras/ficha'
import type { Trata } from '../../regras/concordancia'
import type { Classe, Especie, Personagem, Visual } from '../../regras/tipos'
import { Boneco, Janela } from './pecas'

/** Oito heróis prontos, ou o seu em três escolhas. */
export function EscolherHeroi({ mesa }: { mesa: MesaAberta }) {
  const [montando, setMontando] = useState(false)
  const [vendo, setVendo] = useState<HeroiPronto | null>(null)
  const quemTem = (nome: string) => {
    const p = mesa.personagens.find((x) => x.nome === nome)
    return p && (mesa.jogadores.find((j) => j.uid === p.dono)?.nome ?? 'alguém')
  }

  if (montando) return <MontarHeroi codigo={mesa.codigo} voltar={() => setMontando(false)} />
  return (
    <main className="mesa escolher">
      <header className="topo">
        <h1>Quem você vai ser?</h1>
        <p>Toque em um herói para conhecer a história dele.</p>
      </header>
      <ul className="cartas">
        {HEROIS.map((h) => {
          const dono = quemTem(h.personagem.nome)
          const f = calcularFicha(h.personagem)
          return (
            <li key={h.id}>
              <button className="carta" disabled={!!dono} onClick={() => setVendo(h)}>
                <span className="palco"><Boneco de={h.personagem} /></span>
                <b>{h.personagem.nome}</b>
                <span>{tituloDe(h.personagem)}</span>
                <small>{dono ? `Já é de ${dono}` : `${f.pvMax} de vida, ${f.ca} de armadura`}</small>
              </button>
            </li>
          )
        })}
      </ul>
      <button className="largo" onClick={() => setMontando(true)}>Montar o meu herói</button>
      {vendo && (
        <Janela titulo={vendo.personagem.nome} aoFechar={() => setVendo(null)}>
          <span className="palco grande"><Boneco de={vendo.personagem} tamanho={5} /></span>
          <p><b>{tituloDe(vendo.personagem)}.</b> {CLASSES[vendo.personagem.classe].resumo}</p>
          <p>{vendo.personagem.historia}</p>
          <Confirmar codigo={mesa.codigo} personagem={vendo.personagem} />
        </Janela>
      )}
    </main>
  )
}

function Confirmar({ codigo, personagem }: { codigo: string; personagem: Personagem }) {
  const [estado, setEstado] = useState<'livre' | 'indo' | 'falhou'>('livre')
  const confirmar = () => {
    setEstado('indo')
    escolherHeroi(codigo, personagem).catch((e) => {
      console.error(e)
      setEstado('falhou')
    })
  }
  return (
    <>
      {estado === 'falhou' && <p className="erro" role="alert">Não consegui salvar. Confira a internet e toque de novo.</p>}
      <button className="forte grande" onClick={confirmar} disabled={estado === 'indo'}>Jogar com {personagem.nome.split(' ')[0]}</button>
    </>
  )
}

const APARENCIA = [
  { campo: 'pele', nome: 'Pele', opcoes: ['Clara', 'Morena', 'Parda', 'Negra'] },
  { campo: 'cabelo', nome: 'Cabelo', opcoes: ['Preto', 'Castanho', 'Ruivo', 'Loiro', 'Branco'] },
  { campo: 'cor', nome: 'Cor da roupa', opcoes: ['Vermelho', 'Azul', 'Verde', 'Roxo'] },
] as const

function MontarHeroi({ codigo, voltar }: { codigo: string; voltar: () => void }) {
  const [classe, setClasse] = useState<Classe>('guerreiro')
  const [especie, setEspecie] = useState<Especie>('humano')
  const [trata, setTrata] = useState<Trata>('ele')
  const [visual, setVisual] = useState<Visual>({ pele: 0, cabelo: 1, cor: 0, barba: false })
  const [nome, setNome] = useState('')
  const [estado, setEstado] = useState<'livre' | 'indo' | 'falhou'>('livre')

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) return
    setEstado('indo')
    escolherHeroi(codigo, criarPersonagem({ nome, classe, especie, visual, trata })).catch((erro) => {
      console.error(erro)
      setEstado('falhou')
    })
  }

  return (
    <main className="mesa escolher">
      <button className="voltar" onClick={voltar}>Ver os heróis prontos</button>
      <h1>Seu herói</h1>
      <form className="montar" onSubmit={enviar}>
        <span className="palco grande"><Boneco de={{ classe, visual }} tamanho={5} /></span>
        <Escolha titulo="O que ele faz" nome="classe" valor={classe} aoMudar={setClasse} opcoes={Object.entries(CLASSES) as [Classe, (typeof CLASSES)[Classe]][]} />
        <Escolha titulo="De que povo ele é" nome="especie" valor={especie} aoMudar={setEspecie} opcoes={Object.entries(ESPECIES) as [Especie, (typeof ESPECIES)[Especie]][]} />
        <fieldset>
          <legend>Aparência</legend>
          {APARENCIA.map(({ campo, nome: rotulo, opcoes }) => (
            <label className="campo" key={campo}>
              {rotulo}
              <select value={visual[campo]} onChange={(e) => setVisual({ ...visual, [campo]: Number(e.target.value) })}>
                {opcoes.map((o, i) => <option key={o} value={i}>{o}</option>)}
              </select>
            </label>
          ))}
          <label className="marca"><input type="checkbox" checked={visual.barba} onChange={(e) => setVisual({ ...visual, barba: e.target.checked })} /> Com barba</label>
        </fieldset>
        <fieldset>
          <legend>Nome</legend>
          <div className="duas">
            {(['ele', 'ela'] as const).map((t) => <label key={t}><input type="radio" name="trata" checked={trata === t} onChange={() => setTrata(t)} /><span>{t === 'ele' ? 'Chamar de ele' : 'Chamar de ela'}</span></label>)}
          </div>
          <label className="campo">
            Nome do herói
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} required autoComplete="off" />
          </label>
        </fieldset>
        {estado === 'falhou' && <p className="erro" role="alert">Não consegui salvar. Confira a internet e toque de novo.</p>}
        <button className="forte grande" disabled={!nome.trim() || estado === 'indo'}>Entrar na aventura</button>
      </form>
    </main>
  )
}

function Escolha<T extends string>({ titulo, nome, valor, opcoes, aoMudar }: {
  titulo: string
  nome: string
  valor: T
  opcoes: [T, { nome: string; resumo: string }][]
  aoMudar: (v: T) => void
}) {
  return (
    <fieldset>
      <legend>{titulo}</legend>
      {opcoes.map(([id, o]) => (
        <label key={id} className="opcao">
          <input type="radio" name={nome} checked={valor === id} onChange={() => aoMudar(id)} />
          <span><b>{o.nome}</b> {o.resumo}</span>
        </label>
      ))}
    </fieldset>
  )
}
