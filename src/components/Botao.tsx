import type { ButtonHTMLAttributes } from 'react'

type Variante = 'primario' | 'secundario' | 'perigo' | 'sucesso' | 'fantasma'
type Tamanho = 'sm' | 'md' | 'lg' | 'xl'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-destaque text-destaque-texto hover:brightness-105',
  secundario: 'bg-preenchimento text-texto hover:brightness-95 dark:hover:brightness-125',
  perigo: 'bg-[#d70015] text-white hover:brightness-110',
  sucesso: 'bg-[#1f7a36] text-white hover:brightness-110',
  fantasma: 'text-texto hover:bg-preenchimento',
}

const TAMANHOS: Record<Tamanho, string> = {
  sm: 'min-h-10 px-4 text-sm',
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
      className={`inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition motion-safe:active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${VARIANTES[variante]} ${TAMANHOS[tamanho]} ${className}`}
      {...props}
    />
  )
}
