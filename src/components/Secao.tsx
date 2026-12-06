import type { ReactNode } from 'react'

/** Bloco agrupado (cartão sem borda sobre o fundo) usado nas telas de configuração e relatórios. */
export function Secao({
  titulo,
  acoes,
  className = '',
  children,
}: {
  titulo: ReactNode
  acoes?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`grid gap-4 rounded-[22px] bg-superficie p-5 md:p-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-semibold">{titulo}</h2>
        {acoes}
      </div>
      {children}
    </section>
  )
}
