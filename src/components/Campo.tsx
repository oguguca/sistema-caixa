import type { InputHTMLAttributes, ReactNode } from 'react'
import { formatarValor } from '../utils/dinheiro'

export const classeCampo =
  'min-h-12 w-full rounded-xl border border-borda bg-fundo px-3 text-lg text-texto outline-none placeholder:text-suave/60 focus:border-destaque focus:ring-2 focus:ring-destaque/30'

export function Rotulo({ texto, dica, children }: { texto: string; dica?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-semibold text-suave">{texto}</span>
      {children}
      {dica && <span className="text-xs text-suave">{dica}</span>}
    </label>
  )
}

export function CampoTexto({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${classeCampo} ${className}`} {...props} />
}

type PropsMoeda = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  valor: number
  aoMudar: (centavos: number) => void
}

/**
 * Campo de dinheiro estilo caixa registradora: os dígitos entram pela direita.
 * Digitar 1, 2, 5, 0 resulta em R$ 12,50. Funciona bem com o teclado numérico do celular.
 */
export function CampoMoeda({ valor, aoMudar, className = '', ...props }: PropsMoeda) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-suave">R$</span>
      <input
        inputMode="numeric"
        autoComplete="off"
        value={formatarValor(valor)}
        onChange={(e) => {
          const digitos = e.target.value.replace(/\D/g, '').slice(0, 11)
          aoMudar(digitos ? parseInt(digitos, 10) : 0)
        }}
        onFocus={(e) => e.target.select()}
        className={`${classeCampo} num pl-11 text-right ${className}`}
        {...props}
      />
    </div>
  )
}

type PropsNumero = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  valor: number
  aoMudar: (valor: number) => void
  sufixo?: string
  casas?: number
}

/** Campo numérico com vírgula decimal (ex.: percentual ou quantidade). */
export function CampoNumero({ valor, aoMudar, sufixo, casas = 2, className = '', ...props }: PropsNumero) {
  return (
    <div className="relative">
      <input
        inputMode="decimal"
        autoComplete="off"
        defaultValue={Number.isFinite(valor) ? String(valor).replace('.', ',') : ''}
        key={valor}
        onBlur={(e) => {
          const numero = Number(e.target.value.replace(/\s/g, '').replace(',', '.'))
          if (Number.isFinite(numero)) aoMudar(Number(numero.toFixed(casas)))
          else e.target.value = String(valor).replace('.', ',')
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
        }}
        onFocus={(e) => e.target.select()}
        className={`${classeCampo} num text-right ${sufixo ? 'pr-9' : ''} ${className}`}
        {...props}
      />
      {sufixo && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-suave">{sufixo}</span>
      )}
    </div>
  )
}
