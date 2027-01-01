import { useEffect, useState } from 'react'
import { acompanhar } from './mesa'
import type { Mesa } from './tipos'

export function useMesa(codigo: string): Mesa {
  const [mesa, setMesa] = useState<Mesa>({ estado: 'carregando' })
  useEffect(() => acompanhar(codigo, setMesa), [codigo])
  return mesa
}
