import { useEffect, useRef } from 'react'
import { desenharPaisagem } from './desenharPaisagem'

const QUADROS_POR_SEGUNDO = 6

export function Paisagem({ descricao }: { descricao: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const tela = ref.current
    const ctx = tela?.getContext('2d')
    if (!tela || !ctx) return

    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)')
    let quadro = 0

    const pintar = () => {
      // Cada pixel do desenho ocupa um número inteiro de pixels da tela.
      const ponto = innerWidth < 700 ? 3 : 4
      const largura = Math.ceil(tela.clientWidth / ponto)
      const altura = Math.ceil(tela.clientHeight / ponto)
      if (!largura || !altura) return
      if (tela.width !== largura || tela.height !== altura) {
        tela.width = largura
        tela.height = altura
      }
      desenharPaisagem(ctx, largura, altura, semMovimento.matches ? 0 : quadro)
    }

    const relogio = setInterval(() => {
      if (semMovimento.matches || document.hidden) return
      quadro++
      pintar()
    }, 1000 / QUADROS_POR_SEGUNDO)
    const tamanho = new ResizeObserver(pintar)
    tamanho.observe(tela)
    pintar()

    return () => {
      clearInterval(relogio)
      tamanho.disconnect()
    }
  }, [])

  return <canvas ref={ref} className="paisagem" role="img" aria-label={descricao} />
}
