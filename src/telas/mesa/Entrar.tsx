import { useState, type FormEvent } from 'react'
import { lerChave } from '../../mesa/codigo'
import { assumirMestre, entrar, Falha } from '../../mesa/mesa'

/** Roda um envio e guarda a mensagem de erro para a tela. */
export function useEnvio() {
  const [indo, setIndo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const enviar = async (fazer: () => Promise<unknown>) => {
    setIndo(true)
    setErro(null)
    try {
      await fazer()
    } catch (e) {
      if (!(e instanceof Falha)) console.error(e)
      setErro(e instanceof Falha ? e.message : 'Não deu certo. Confira a internet e tente de novo.')
    } finally {
      setIndo(false)
    }
  }
  return { indo, erro, setErro, enviar }
}

export function Entrar({ codigo, nomeDaMesa, trancada }: { codigo: string; nomeDaMesa: string; trancada: boolean }) {
  const [nome, setNome] = useState('')
  const [chave, setChave] = useState('')
  const [mestre, setMestre] = useState(false)
  const { indo, erro, setErro, enviar } = useEnvio()

  const aoEnviar = (e: FormEvent) => {
    e.preventDefault()
    if (!mestre) return void enviar(() => entrar(codigo, nome))
    const lida = lerChave(chave)
    if (!lida) return setErro('A chave tem 12 letras, em 3 grupos de 4.')
    void enviar(() => assumirMestre(codigo, lida))
  }
  const trocar = () => {
    setMestre(!mestre)
    setErro(null)
  }

  return (
    <main className="mesa porta">
      <a className="voltar" href="#/">Início</a>
      <h1>{nomeDaMesa}</h1>
      <form onSubmit={aoEnviar}>
        {mestre ? (
          <label className="campo">
            Chave do mestre
            <input key="chave" value={chave} onChange={(e) => setChave(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABCD-EFGH-JKMN" />
          </label>
        ) : trancada ? (
          <p>A mesa está trancada e não aceita gente nova. Peça ao mestre para abrir.</p>
        ) : (
          <label className="campo">
            Seu nome
            <input key="nome" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={30} autoComplete="given-name" required />
          </label>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        {(mestre || !trancada) && <button className="forte grande" disabled={indo || !(mestre ? chave : nome).trim()}>{mestre ? 'Voltar como mestre' : 'Sentar à mesa'}</button>}
        <button type="button" className="discreto" onClick={trocar}>{mestre ? 'Entrar como jogador' : 'Sou o mestre desta mesa'}</button>
      </form>
    </main>
  )
}
