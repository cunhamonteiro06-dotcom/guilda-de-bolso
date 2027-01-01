import { useEffect, useRef, type ReactNode } from 'react'
import { carregarVila } from '../../arte/folhas'
import { criarHeroi } from '../../arte/herois'
import type { Personagem } from '../../regras/tipos'

/** O boneco do herói, de frente, parado. */
export function Boneco({ de: { classe, visual }, tamanho = 3 }: { de: Pick<Personagem, 'classe' | 'visual'>; tamanho?: number }) {
  const { pele, cabelo, cor, barba } = visual
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let vivo = true
    carregarVila().then((folha) => {
      const tela = ref.current
      if (!vivo || !tela) return
      const { c } = criarHeroi(folha, classe, { pele, cabelo, cor, barba }).baixo[0]!
      tela.width = c.width
      tela.height = c.height
      tela.getContext('2d')!.drawImage(c, 0, 0)
    }, () => {}) // sem a imagem, o nome e o texto continuam dizendo quem é
    return () => {
      vivo = false
    }
  }, [classe, pele, cabelo, cor, barba])
  return <canvas ref={ref} width={27} height={35} className="boneco" style={{ width: 27 * tamanho, height: 35 * tamanho }} aria-hidden="true" />
}

export function Vida({ pv, max }: { pv: number; max: number }) {
  const parte = Math.max(0, Math.min(1, pv / max))
  return (
    <div className="vida" role="meter" aria-label="Vida" aria-valuenow={pv} aria-valuemin={0} aria-valuemax={max}>
      <i style={{ width: `${parte * 100}%` }} data-nivel={parte > 0.5 ? 'bem' : parte > 0.25 ? 'mal' : 'grave'} />
      <b>{pv} de {max}</b>
    </div>
  )
}

/** Usos que restam: cheio dá para usar, vazio já foi. */
export function Pontos({ tem, max, nome }: { tem: number; max: number; nome: string }) {
  return (
    <span className="pontos" role="img" aria-label={`${nome}: ${tem} de ${max}`}>
      {Array.from({ length: max }, (_, i) => <i key={i} data-cheio={i < tem || undefined} />)}
    </span>
  )
}

export interface Aba {
  id: string
  nome: string
  conteudo: ReactNode
  /** Some na tela larga, onde o conteúdo já aparece ao lado. */
  soEstreita?: boolean
}

/** `antes` aparece acima do conteúdo em qualquer aba. */
export function Abas({ abas, atual, aoMudar, antes }: { abas: Aba[]; atual: string; aoMudar: (id: string) => void; antes?: ReactNode }) {
  const aba = abas.find((a) => a.id === atual) ?? abas[0]!
  return (
    <>
      <div className="aba">
        {antes}
        <div role="tabpanel" id={`painel-${aba.id}`} aria-labelledby={`aba-${aba.id}`} key={aba.id}>{aba.conteudo}</div>
      </div>
      <nav className="abas" role="tablist">
        {abas.map((a) => (
          <button
            key={a.id} id={`aba-${a.id}`} role="tab" aria-selected={a === aba} aria-controls={`painel-${a.id}`}
            className={a.soEstreita ? 'so-estreita' : undefined} onClick={() => aoMudar(a.id)}
          >
            {a.nome}
          </button>
        ))}
      </nav>
    </>
  )
}

/** Janela por cima da tela. Fecha com Esc, no fundo ou no botão. */
export function Janela({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
  }, [])
  return (
    <dialog ref={ref} className="janela" aria-label={titulo} onClose={aoFechar} onClick={(e) => e.target === ref.current && ref.current!.close()}>
      <div className="janela-dentro">
        <header>
          <h2>{titulo}</h2>
          <button className="fechar" aria-label="Fechar" onClick={() => ref.current!.close()}>×</button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export const comSinal = (n: number) => (n < 0 ? `−${Math.abs(n)}` : `+${n}`)
