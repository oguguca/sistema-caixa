import { useLiveQuery } from 'dexie-react-hooks'
import { custoUnitario } from '../utils/precificacao'
import { db } from './banco'
import type { Compra } from './tipos'

/** Compras da mais recente para a mais antiga. */
export function useCompras(): Compra[] {
  return useLiveQuery(() => db.compras.orderBy('data').reverse().toArray(), []) ?? []
}

/**
 * Grava a compra calculando o custo unitário.
 * Com `atualizarCusto`, o custo do produto no cadastro passa a ser o desta compra.
 */
export async function salvarCompra(dados: Omit<Compra, 'custoUnitario'>, atualizarCusto: boolean): Promise<Compra> {
  if (dados.quantidadeEmbalagens <= 0 || dados.unidadesPorEmbalagem <= 0) {
    throw new Error('Informe a quantidade comprada.')
  }
  if (dados.valorPago <= 0) throw new Error('Informe o valor pago.')

  return db.transaction('rw', db.compras, db.produtos, async () => {
    const produto = await db.produtos.get(dados.produtoId)
    if (!produto) throw new Error('Produto não encontrado.')
    const compra: Compra = {
      ...dados,
      fornecedor: dados.fornecedor?.trim() || undefined,
      custoUnitario: custoUnitario(dados),
    }
    if (compra.id) await db.compras.put(compra)
    else compra.id = (await db.compras.add(compra)) as number
    if (atualizarCusto) await db.produtos.update(produto.id!, { custo: compra.custoUnitario })
    return compra
  })
}

export async function excluirCompra(id: number) {
  await db.compras.delete(id)
}

/** Custo da compra anterior do mesmo produto (para mostrar se subiu ou caiu). */
export function custoAnterior(compras: Compra[], compra: Compra): number | undefined {
  return compras
    .filter((c) => c.produtoId === compra.produtoId && (c.data < compra.data || (c.data === compra.data && c.id! < compra.id!)))
    .sort((a, b) => b.data - a.data || b.id! - a.id!)[0]?.custoUnitario
}
