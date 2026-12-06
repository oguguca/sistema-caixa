import { useEffect } from 'react'

/**
 * Mantém a tela do aparelho acesa enquanto a tela que usa o hook estiver aberta
 * (no balcão, o tablet não apaga no meio do atendimento). Sem suporte no navegador, não faz nada.
 */
export function useTelaAcesa() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let trava: WakeLockSentinel | null = null
    let ativo = true

    const pedir = async () => {
      if (!ativo || document.visibilityState !== 'visible') return
      try {
        const nova = await navigator.wakeLock.request('screen')
        // Saiu da tela enquanto o pedido estava em andamento: devolve a trava.
        if (!ativo) nova.release().catch(() => {})
        else trava = nova
      } catch {
        // Bateria fraca ou permissão negada: segue normal, sem travar a tela.
      }
    }

    // O navegador solta a trava ao trocar de aba; pedimos de novo ao voltar.
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') pedir()
    }

    pedir()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      ativo = false
      document.removeEventListener('visibilitychange', aoVoltar)
      trava?.release().catch(() => {})
    }
  }, [])
}
