import type { ButtonHTMLAttributes } from 'react'

type Variante = 'primario' | 'secundario' | 'perigo' | 'sucesso' | 'fantasma'
type Tamanho = 'sm' | 'md' | 'lg' | 'xl'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-destaque text-destaque-texto hover:brightness-110',
  secundario: 'border border-borda bg-superficie-2 text-texto hover:brightness-110',
  perigo: 'bg-red-600 text-white hover:bg-red-500',
  sucesso: 'bg-green-600 text-white hover:bg-green-500',
  fantasma: 'text-texto hover:bg-superficie-2',
}

const TAMANHOS: Record<Tamanho, string> = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-12 px-4 text-base',
  lg: 'min-h-14 px-5 text-lg',
  xl: 'min-h-16 px-6 text-xl',
}

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  tamanho?: Tamanho
}

export function Botao({ variante = 'secundario', tamanho = 'md', className = '', type = 'button', ...props }: BotaoProps) {
  return (
    <button
      type={type}
      className={`inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`}
      {...props}
    />
  )
}
