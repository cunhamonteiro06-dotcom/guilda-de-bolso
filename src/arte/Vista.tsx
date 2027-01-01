import { useEffect, useRef, useState } from 'react'
import { prepararCena, type Camera } from './cena'
import { ligarCinema, NOITE } from './cinema'
import { carregarVila } from './folhas'
import { montarPedrafonte } from './pedrafonte'
import { enquadrar } from './enquadrar'
import { novaTela } from './pixel'

const QUADROS_POR_SEGUNDO = 18

export function Vista({ descricao }: { descricao: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [estado, setEstado] = useState<'carregando' | 'pronta' | 'falhou'>('carregando')

  useEffect(() => {
    const tela = ref.current!
    const parado = matchMedia('(prefers-reduced-motion: reduce)')
    let vivo = true
    let pedido = 0
    let desligar = () => {}

    const comecar = async () => {
      const cena = montarPedrafonte(await carregarVila())
      if (!vivo) return
      let cinema = ligarCinema(tela)
      const [fonte, g] = novaTela(1, 1)
      let pintar = (_tempo: number) => {}
      let camera: Camera | undefined
      let ultimo = 0

      const medir = () => {
        const nova = enquadrar(tela.clientWidth, tela.clientHeight)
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
  }, [])

  return <canvas ref={ref} className="vista" data-estado={estado} role="img" aria-label={descricao} />
}
