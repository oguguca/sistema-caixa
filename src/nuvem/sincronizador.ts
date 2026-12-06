import { useSyncExternalStore } from 'react'
import type { BancoCaixa } from '../db/banco'
import type { FilaExclusoes } from '../sync/rastreamento'
import { contarPendencias, sincronizar, type Marcador, type Remoto } from '../sync/sincronizar'

export interface EstadoSinc {
  fase: 'ocioso' | 'sincronizando' | 'offline' | 'erro'
  pendentes: number
  ultimaVez: number | null
  erro?: string
}

const INTERVALO_MS = 30_000
const ESPERA_APOS_MUDANCA_MS = 2_000

let estado: EstadoSinc = { fase: 'ocioso', pendentes: 0, ultimaVez: null }
const ouvintes = new Set<() => void>()

function atualizar(parcial: Partial<EstadoSinc>) {
  estado = { ...estado, ...parcial }
  ouvintes.forEach((f) => f())
}

let rodadaAtual: (() => Promise<void>) | null = null

/** Pede uma sincronização agora (ex.: botão "Sincronizar agora"). */
export function sincronizarAgora() {
  return rodadaAtual?.() ?? Promise.resolve()
}

export function useSincronizacao() {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => estado,
  )
}

export function marcadorNoNavegador(chave: string): Marcador {
  return { ler: () => localStorage.getItem(chave), gravar: (v) => localStorage.setItem(chave, v) }
}

/**
 * Mantém o aparelho em dia com a nuvem: sincroniza ao abrir, a cada 30 s, quando a internet volta,
 * quando o app volta para a tela e logo depois de cada alteração. Devolve a função que desliga tudo.
 */
export function iniciarSincronizacao(banco: BancoCaixa, remoto: Remoto, fila: FilaExclusoes, marcador: Marcador) {
  let rodando: Promise<void> | null = null
  let deNovo = false
  let espera: ReturnType<typeof setTimeout> | undefined

  const contar = async () => atualizar({ pendentes: await contarPendencias(banco, fila) })

  const rodada = async (): Promise<void> => {
    if (rodando) {
      deNovo = true
      return rodando
    }
    rodando = (async () => {
      if (!navigator.onLine) {
        atualizar({ fase: 'offline' })
        await contar()
        return
      }
      atualizar({ fase: 'sincronizando', erro: undefined })
      try {
        await sincronizar(banco, remoto, fila, marcador)
        atualizar({ fase: 'ocioso', ultimaVez: Date.now() })
      } catch (falha) {
        atualizar({ fase: navigator.onLine ? 'erro' : 'offline', erro: (falha as Error).message })
      }
      await contar()
    })().finally(() => {
      rodando = null
      if (deNovo) {
        deNovo = false
        rodada()
      }
    })
    return rodando
  }

  /** Chamado a cada alteração local: espera um instante para juntar várias numa só rodada. */
  const aoMudar = () => {
    clearTimeout(espera)
    espera = setTimeout(() => {
      contar()
      rodada()
    }, ESPERA_APOS_MUDANCA_MS)
  }

  const aoVoltar = () => document.visibilityState === 'visible' && rodada()
  const aoFicarOffline = () => atualizar({ fase: 'offline' })

  rodadaAtual = rodada
  const relogio = setInterval(rodada, INTERVALO_MS)
  window.addEventListener('online', rodada)
  window.addEventListener('offline', aoFicarOffline)
  document.addEventListener('visibilitychange', aoVoltar)
  rodada()

  return {
    aoMudar,
    parar: () => {
      clearInterval(relogio)
      clearTimeout(espera)
      window.removeEventListener('online', rodada)
      window.removeEventListener('offline', aoFicarOffline)
      document.removeEventListener('visibilitychange', aoVoltar)
      rodadaAtual = null
    },
  }
}
