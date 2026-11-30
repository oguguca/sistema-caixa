import type { SelectHTMLAttributes } from 'react'
import type { Categoria, Produto } from '../db/tipos'
import { classeCampo } from './Campo'

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange'> & {
  produtos: Produto[]
  categorias: Categoria[]
  valor: number | ''
  aoMudar: (id: number | '') => void
  /** Texto da opção vazia (ex.: "Todos os produtos"). */
  vazio?: string
}

/** Lista de produtos agrupada por categoria. */
export function SeletorProduto({ produtos, categorias, valor, aoMudar, vazio = 'Escolha o produto', className = '', ...props }: Props) {
  const ordenados = [...produtos].sort((a, b) => a.nome.localeCompare(b.nome))
  const semCategoria = ordenados.filter((p) => !categorias.some((c) => c.id === p.categoriaId))
  return (
    <select
      value={valor}
      onChange={(e) => aoMudar(e.target.value ? Number(e.target.value) : '')}
      className={`${classeCampo} ${className}`}
      {...props}
    >
      <option value="">{vazio}</option>
      {categorias.map((c) => {
        const daCategoria = ordenados.filter((p) => p.categoriaId === c.id)
        if (daCategoria.length === 0) return null
        return (
          <optgroup key={c.id} label={c.nome}>
            {daCategoria.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
                {p.ativo ? '' : ' (inativo)'}
              </option>
            ))}
          </optgroup>
        )
      })}
      {semCategoria.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nome}
        </option>
      ))}
    </select>
  )
}
