import type { ReactNode } from 'react'

/** Bloco agrupado (cartão sem borda sobre o fundo) usado nas telas de configuração e relatórios. */
export function Secao({ titulo, acoes, children }: { titulo: ReactNode; acoes?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-3 rounded-2xl bg-superficie p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-semibold">{titulo}</h2>
        {acoes}
      </div>
      {children}
    </section>
  )
}
