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
      className={`folha mx-auto mt-auto mb-0 w-full ${largura} rounded-t-[28px] bg-superficie p-0 text-texto shadow-cartao backdrop:bg-black/40 sm:m-auto sm:w-[calc(100%-2rem)] sm:rounded-[28px]`}
    >
      {aberto && (
        <div className="flex max-h-[92dvh] flex-col pb-[env(safe-area-inset-bottom)] sm:max-h-[90dvh] sm:pb-0">
          <header className="flex items-center justify-between gap-3 py-2 pr-2 pl-5">
            <h2 className="pt-2 text-xl font-semibold">{titulo}</h2>
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar"
              className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-preenchimento text-suave group-hover:text-texto">
                <X size={18} strokeWidth={2.5} />
              </span>
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-5">{children}</div>
          {rodape && <footer className="flex flex-wrap justify-end gap-2 border-t border-borda px-5 py-4">{rodape}</footer>}
        </div>
      )}
    </dialog>
  )
}
