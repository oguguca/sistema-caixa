import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react'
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

/** Campo numérico com vírgula decimal (ex.: percentual ou quantidade). Atualiza o valor a cada tecla. */
export function CampoNumero({ valor, aoMudar, sufixo, casas = 2, className = '', ...props }: PropsNumero) {
  const formatar = (n: number) => (Number.isFinite(n) ? String(n).replace('.', ',') : '')
  const [texto, setTexto] = useState(() => formatar(valor))
  const [focado, setFocado] = useState(false)

  // Fora de foco, o texto acompanha o valor vindo de fora (ex.: botão "Zerar").
  useEffect(() => {
    if (!focado) setTexto(formatar(valor))
  }, [valor, focado])

  return (
    <div className="relative">
      <input
        inputMode="decimal"
        autoComplete="off"
        value={texto}
        onChange={(e) => {
          const novo = e.target.value.replace(/[^\d,.]/g, '')
          setTexto(novo)
          const numero = novo === '' ? 0 : Number(novo.replace(',', '.'))
          if (Number.isFinite(numero)) aoMudar(Number(numero.toFixed(casas)))
        }}
        onFocus={(e) => {
          setFocado(true)
          e.target.select()
        }}
        onBlur={() => setFocado(false)}
        className={`${classeCampo} num text-right ${sufixo ? 'pr-9' : ''} ${className}`}
        {...props}
      />
      {sufixo && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-suave">{sufixo}</span>
      )}
    </div>
  )
}
