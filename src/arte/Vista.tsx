import { useEffect, useRef, useState } from 'react'
import { LUGARES, type IdDeLugar } from '../conteudo/aventura/lugares'
import { HEROIS } from '../conteudo/herois'
import type { Personagem } from '../regras/tipos'
import { prepararCena, type Camera } from './cena'
import { ligarCinema, NOITE } from './cinema'
import { carregarVila } from './folhas'
import { criarHeroi } from './herois'
import { MONTAR } from './lugares'
import { enquadrar, enquadrarQuadro } from './enquadrar'
import { novaTela } from './pixel'

const QUADROS_POR_SEGUNDO = 18

type Figurante = Pick<Personagem, 'classe' | 'visual'>

// Quem aparece na capa: um herói de cada classe.
const DA_CAPA: Figurante[] = ['bento', 'iris', 'celeste', 'cael'].map((id) => HEROIS.find((h) => h.id === id)!.personagem)

/** Um lugar da aventura, vivo. Como capa do site, a câmera deixa espaço para o texto. */
export function Vista({ lugar, grupo = DA_CAPA, capa = false, descricao = LUGARES[lugar].descricao }: {
  lugar: IdDeLugar
  grupo?: Figurante[]
  capa?: boolean
  descricao?: string
}) {
  // Só a aparência importa: mudar a vida de alguém não pode remontar a cena.
  const quem = JSON.stringify(grupo.map(({ classe, visual }) => ({ classe, visual })))
  const ref = useRef<HTMLCanvasElement>(null)
  const [estado, setEstado] = useState<'carregando' | 'pronta' | 'falhou'>('carregando')

  useEffect(() => {
    const tela = ref.current!
    const parado = matchMedia('(prefers-reduced-motion: reduce)')
    let vivo = true
    let pedido = 0
    let desligar = () => {}

    const comecar = async () => {
      const folha = await carregarVila()
      if (!vivo) return
      const cena = MONTAR[lugar](folha)
      const presentes = (JSON.parse(quem) as Figurante[]).slice(0, cena.vagas.length)
      presentes.forEach(({ classe, visual }, i) => {
        const { x, y, dir } = cena.vagas[i]!
        cena.coisas.push({ x, y, quadros: [criarHeroi(folha, classe, visual)[dir][0]!], sombra: 8 })
      })
      let cinema = ligarCinema(tela)
      const [fonte, g] = novaTela(1, 1)
      let pintar = (_tempo: number) => {}
      let camera: Camera | undefined
      let ultimo = 0

      const medir = () => {
        if (!vivo || !tela.clientWidth || !tela.clientHeight) return // saiu da tela enquanto carregava
        const nova = capa ? enquadrar(tela.clientWidth, tela.clientHeight) : enquadrarQuadro(tela.clientWidth, tela.clientHeight, cena.foco)
        if (nova.largura === camera?.largura && nova.altura === camera.altura) return
        camera = nova
        fonte.width = nova.largura
        fonte.height = nova.altura
        const cenaPronta = prepararCena(cena, nova)
        pintar = (tempo) => {
          cenaPronta(g, tempo)
          cinema.revelar(fonte, NOITE, tempo)
        }
        pintar(ultimo)
      }
      const girar = (agora: number) => {
        pedido = requestAnimationFrame(girar)
        const tempo = agora / 1000
        if (parado.matches || tempo - ultimo < 1 / QUADROS_POR_SEGUNDO) return
        ultimo = tempo
        pintar(tempo)
      }
      // Se o aparelho soltar a placa de vídeo, a cena volta quando ele devolver.
      const perdeu = (e: Event) => e.preventDefault()
      const voltou = () => {
        cinema = ligarCinema(tela)
        pintar(ultimo)
      }

      const tamanho = new ResizeObserver(medir)
      tamanho.observe(tela)
      tela.addEventListener('webglcontextlost', perdeu)
      tela.addEventListener('webglcontextrestored', voltou)
      medir()
      pedido = requestAnimationFrame(girar)
      setEstado('pronta')
      desligar = () => {
        tamanho.disconnect()
        tela.removeEventListener('webglcontextlost', perdeu)
        tela.removeEventListener('webglcontextrestored', voltou)
      }
    }
    // Sem a imagem, a página continua inteira sobre o fundo escuro.
    comecar().catch(() => vivo && setEstado('falhou'))

    return () => {
      vivo = false
      cancelAnimationFrame(pedido)
      desligar()
    }
  }, [lugar, quem, capa])

  return <canvas ref={ref} key={lugar} className={capa ? 'vista' : 'vista quadro'} data-estado={estado} role="img" aria-label={descricao} />
}
