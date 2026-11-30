import { useEffect, useRef } from 'react'

/** Verdadeiro quando o foco está num campo de texto (para não roubar teclas digitadas). */
function digitando(alvo: EventTarget | null): boolean {
  const el = alvo as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

interface Opcoes {
  /** Dispara mesmo com o foco num campo de texto (ex.: F2). */
  emCampos?: boolean
  /** Dispara mesmo com uma janela (modal) aberta. */
  comModal?: boolean
  ativo?: boolean
}

/**
 * Registra um atalho de teclado global. `tecla` segue KeyboardEvent.key ("F2", "/", "Escape").
 * Por padrão é ignorado enquanto se digita num campo ou com uma janela aberta.
 */
export function useAtalho(tecla: string, acao: (e: KeyboardEvent) => void, opcoes: Opcoes = {}) {
  const { emCampos = false, comModal = false, ativo = true } = opcoes
  const refAcao = useRef(acao)
  refAcao.current = acao

  useEffect(() => {
    if (!ativo) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key !== tecla || e.ctrlKey || e.metaKey || e.altKey) return
      if (!emCampos && digitando(e.target)) return
      if (!comModal && document.querySelector('dialog[open]')) return
      e.preventDefault()
      refAcao.current(e)
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [tecla, emCampos, comModal, ativo])
}
