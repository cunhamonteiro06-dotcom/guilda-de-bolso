import { useState, type FormEvent } from 'react'
import { criarMesa } from '../../mesa/mesa'
import { irPara } from '../../rota'
import { useEnvio } from './Entrar'

export default function Criar() {
  const [nome, setNome] = useState('')
  const { indo, erro, enviar } = useEnvio()
  const aoEnviar = (e: FormEvent) => {
    e.preventDefault()
    void enviar(async () => irPara(`mesa/${await criarMesa(nome)}`))
  }
  return (
    <main className="mesa porta">
      <a className="voltar" href="#/">Início</a>
      <h1>Nova mesa</h1>
      <p>Você será o mestre: conta a história e faz o papel de todo mundo que não é herói.</p>
      <form onSubmit={aoEnviar}>
        <label className="campo">
          Nome da mesa
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} placeholder="Aventura de sexta" required autoComplete="off" />
        </label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="forte grande" disabled={indo || !nome.trim()}>{indo ? 'Criando…' : 'Criar mesa'}</button>
      </form>
    </main>
  )
}
