import type { ReactNode } from 'react'
import { BotaoAjuda } from './Tutorial'

/** Título grande da página com área opcional para ações à direita e o botão "?" do tutorial. */
export function Cabecalho({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-4 pt-5 pb-4 md:px-6 md:pt-8">
      <h1 className="text-[28px] leading-tight font-bold tracking-tight md:text-[34px]">{titulo}</h1>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <BotaoAjuda />
      </div>
    </header>
  )
}
