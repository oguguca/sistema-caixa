import { useEffect } from 'react'
import { salvarConfig, useConfig } from '../db/config'
import type { Configuracoes } from '../db/tipos'

/** Aplica o tema da configuração na página e guarda uma cópia para o próximo carregamento. */
export function useTema() {
  const { tema } = useConfig()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'escuro' ? '#0d0f13' : '#f1f2f4')
    localStorage.setItem('tema', tema)
  }, [tema])

  const alternar = () => salvarConfig({ tema: (tema === 'escuro' ? 'claro' : 'escuro') as Configuracoes['tema'] })
  return { tema, alternar }
}
