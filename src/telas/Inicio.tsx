import { useState, type FormEvent } from 'react'
import { Vista } from '../arte/Vista'
import { lerCodigo } from '../mesa/codigo'
import { temServidor } from '../mesa/config'
import { lerRecentes } from '../mesa/recentes'
import { irPara } from '../rota'

export function Inicio() {
  return (
    <main className="inicio">
      <Vista capa lugar="praca" descricao="Praça de uma vila à noite, cercada pela mata. Quatro aventureiros se aquecem na fogueira. Atrás deles, a torre do sino está vazia." />
      <div className="inicio-texto">
        <h1>Guilda de Bolso</h1>
        <p>RPG de mesa no celular. Um de vocês conta a história, os outros vivem a aventura.</p>
        {temServidor ? <Portas /> : <p className="aviso">A mesa está sendo montada. Em breve você cria a sua e chama os amigos por aqui.</p>}
        <nav>
          <a href="#/guia">Como jogar</a>
          <a href="#/sobre">Sobre o jogo</a>
        </nav>
      </div>
    </main>
  )
}

function Portas() {
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState(false)
  const [recentes] = useState(lerRecentes)
  const entrar = (e: FormEvent) => {
    e.preventDefault()
    const codigo = lerCodigo(texto)
    setErro(!codigo)
    if (codigo) irPara(`mesa/${codigo}`)
  }
  return (
    <div className="portas">
      {recentes.length > 0 && (
        <ul aria-label="Suas mesas">
          {recentes.slice(0, 2).map((m) => <li key={m.codigo}><a className="botao forte" href={`#/mesa/${m.codigo}`}>Continuar {m.nome}</a></li>)}
        </ul>
      )}
      <form onSubmit={entrar}>
        <label htmlFor="codigo">Código da mesa</label>
        <input id="codigo" value={texto} onChange={(e) => setTexto(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABCDEF" aria-invalid={erro} aria-describedby={erro ? 'codigo-erro' : undefined} />
        <button className={recentes.length ? undefined : 'forte'}>Entrar</button>
      </form>
      {erro && <p id="codigo-erro" className="erro" role="alert">O código tem 6 letras. Confira com o mestre.</p>}
      <a className="botao" href="#/criar">Criar uma mesa como mestre</a>
    </div>
  )
}
