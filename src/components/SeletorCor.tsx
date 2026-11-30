import { Check } from 'lucide-react'
import { CORES } from '../utils/cores'

interface Props {
  valor?: string
  aoMudar: (cor: string | undefined) => void
  /** Texto do botão "sem cor" (ex.: "Da categoria"). Se omitido, o botão não aparece. */
  rotuloSemCor?: string
  tamanho?: 'sm' | 'md'
}

export function SeletorCor({ valor, aoMudar, rotuloSemCor, tamanho = 'md' }: Props) {
  const dimensao = tamanho === 'sm' ? 'h-8 w-8' : 'h-11 w-11'
  return (
    <div className="flex flex-wrap items-center gap-2">
      {rotuloSemCor && (
        <button
          type="button"
          onClick={() => aoMudar(undefined)}
          className={`min-h-11 rounded-xl border px-3 text-sm font-semibold ${
            valor === undefined ? 'border-destaque text-destaque' : 'border-borda text-suave'
          }`}
        >
          {rotuloSemCor}
        </button>
      )}
      {CORES.map((cor) => (
        <button
          key={cor.hex}
          type="button"
          title={cor.nome}
          aria-label={cor.nome}
          aria-pressed={valor === cor.hex}
          onClick={() => aoMudar(cor.hex)}
          className={`${dimensao} flex items-center justify-center rounded-full text-white ring-offset-2 ring-offset-superficie ${
            valor === cor.hex ? 'ring-2 ring-texto' : ''
          }`}
          style={{ backgroundColor: cor.hex }}
        >
          {valor === cor.hex && <Check size={18} />}
        </button>
      ))}
    </div>
  )
}
