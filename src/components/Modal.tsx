import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface Props {
  aberto: boolean
  aoFechar: () => void
  titulo: ReactNode
  children: ReactNode
  rodape?: ReactNode
  largura?: string
}

/** Janela modal usando <dialog> nativo: Esc fecha, foco fica preso dentro. */
export function Modal({ aberto, aoFechar, titulo, children, rodape, largura = 'max-w-lg' }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (aberto && !dialogo.open) {
      dialogo.showModal()
      // showModal() foca o primeiro botão (o X). Preferimos o elemento marcado ou o primeiro campo.
      const alvo =
        dialogo.querySelector<HTMLElement>('[data-autofocus]') ??
        dialogo.querySelector<HTMLElement>('input:not([type=hidden]):not([type=checkbox]), select, textarea')
      alvo?.focus()
    }
    if (!aberto && dialogo.open) dialogo.close()
  }, [aberto])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        aoFechar()
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) aoFechar()
      }}
      className={`m-auto w-[calc(100%-1.5rem)] ${largura} rounded-2xl border border-borda bg-superficie p-0 text-texto shadow-2xl backdrop:bg-black/60`}
    >
      {aberto && (
        <div className="flex max-h-[90dvh] flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-borda px-4 py-3">
            <h2 className="text-xl font-bold">{titulo}</h2>
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-suave hover:bg-superficie-2 hover:text-texto"
            >
              <X size={24} />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
          {rodape && <footer className="flex flex-wrap justify-end gap-2 border-t border-borda p-4">{rodape}</footer>}
        </div>
      )}
    </dialog>
  )
}
