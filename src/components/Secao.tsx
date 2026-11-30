import type { ReactNode } from 'react'

/** Bloco com título usado nas telas de configuração e relatórios. */
export function Secao({ titulo, acoes, children }: { titulo: ReactNode; acoes?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-3 rounded-2xl border border-borda bg-superficie p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{titulo}</h2>
        {acoes}
      </div>
      {children}
    </section>
  )
}
