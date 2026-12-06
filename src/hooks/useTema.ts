import { useEffect, useState } from 'react'
import { useConfig } from '../db/config'

const consultaEscuro = () => window.matchMedia('(prefers-color-scheme: dark)')

/**
 * Aplica o tema da configuração na página e guarda uma cópia para o próximo carregamento.
 * No modo 'sistema', acompanha a aparência do aparelho (inclusive quando ela muda sozinha à noite).
 */
export function useTema() {
  const { tema } = useConfig()
  const [sistemaEscuro, setSistemaEscuro] = useState(() => consultaEscuro().matches)

  useEffect(() => {
    const consulta = consultaEscuro()
    const mudar = () => setSistemaEscuro(consulta.matches)
    consulta.addEventListener('change', mudar)
    return () => consulta.removeEventListener('change', mudar)
  }, [])

  const escuro = tema === 'escuro' || (tema === 'sistema' && sistemaEscuro)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', escuro)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', escuro ? '#000000' : '#f2f2f7')
    localStorage.setItem('tema', tema)
  }, [tema, escuro])
}
