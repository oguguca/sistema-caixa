import { useEffect, useState } from 'react'
import { baixarArquivo, carimboArquivo } from '../utils/arquivo'
import { gerarBackup } from './backup'

const CHAVE_ULTIMO = 'ultimoBackup'
const EVENTO = 'backup-baixado'

export const lerUltimoBackup = (): number | null => Number(localStorage.getItem(CHAVE_ULTIMO)) || null

/** Baixa o arquivo de backup e anota a data, avisando as telas abertas (lembrete, Ajustes). */
export async function baixarBackup(): Promise<number> {
  const backup = await gerarBackup()
  baixarArquivo(`backup-caixa_${carimboArquivo()}.json`, JSON.stringify(backup))
  localStorage.setItem(CHAVE_ULTIMO, String(backup.criadoEm))
  window.dispatchEvent(new Event(EVENTO))
  return backup.criadoEm
}

/** Data do último backup baixado neste aparelho, atualizada quando um novo é baixado. */
export function useUltimoBackup(): number | null {
  const [ultimo, setUltimo] = useState(lerUltimoBackup)
  useEffect(() => {
    const atualizar = () => setUltimo(lerUltimoBackup())
    window.addEventListener(EVENTO, atualizar)
    return () => window.removeEventListener(EVENTO, atualizar)
  }, [])
  return ultimo
}

/**
 * Pede ao navegador para não apagar os dados sozinho quando faltar espaço.
 * Devolve se os dados estão protegidos (false quando o navegador não suporta ou recusa).
 */
export async function protegerArmazenamento(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    return (await navigator.storage.persisted()) || (await navigator.storage.persist())
  } catch {
    return false
  }
}
