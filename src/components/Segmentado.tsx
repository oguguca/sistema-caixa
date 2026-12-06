import type { ReactNode } from 'react'

interface Opcao<T> {
  valor: T
  rotulo: ReactNode
}

interface Props<T> {
  opcoes: Opcao<T>[]
  valor: T
  aoMudar: (valor: T) => void
  rotulo: string
  className?: string
}

/** Controle segmentado: escolhas próximas lado a lado, uma selecionada por vez. */
export function Segmentado<T extends string | number>({ opcoes, valor, aoMudar, rotulo, className = '' }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={rotulo} className={`flex rounded-full bg-preenchimento p-1 ${className}`}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor
        return (
          <button
            key={String(o.valor)}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => aoMudar(o.valor)}
            className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors ${
              ativo ? 'bg-superficie text-texto shadow-cartao dark:bg-[#636366]' : 'text-suave hover:text-texto'
            }`}
          >
            {o.rotulo}
          </button>
        )
      })}
    </div>
  )
}
