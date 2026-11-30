import { useEffect, useState } from 'react'

export type Rota = 'caixa' | 'produtos' | 'lucro' | 'fechamento' | 'configuracoes'

const ROTAS: Rota[] = ['caixa', 'produtos', 'lucro', 'fechamento', 'configuracoes']

function lerHash(): Rota {
  const valor = window.location.hash.replace('#/', '') as Rota
  return ROTAS.includes(valor) ? valor : 'caixa'
}

/** Navegação simples por hash (#/caixa, #/produtos...). Funciona offline e sem servidor. */
export function useRota() {
  const [rota, setRota] = useState<Rota>(lerHash)

  useEffect(() => {
    const aoMudar = () => setRota(lerHash())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  const navegar = (nova: Rota) => {
    window.location.hash = `/${nova}`
  }

  return { rota, navegar }
}
