import type { Ajuste, ItemComanda, Produto } from '../db/tipos'
import { percentualDe } from './dinheiro'
import { gerarId } from './id'

/**
 * Funções puras para manipular itens de comanda e calcular totais.
 * Valores em centavos.
 */

/** Lança 1 unidade do produto. Se já houver uma linha do mesmo produto sem observação, soma nela. */
export function adicionarItem(itens: ItemComanda[], produto: Produto, uid = gerarId()): ItemComanda[] {
  const indice = itens.findIndex((i) => i.produtoId === produto.id && !i.observacao)
  if (indice >= 0) {
    return itens.map((item, i) => (i === indice ? { ...item, quantidade: item.quantidade + 1 } : item))
  }
  return [
    ...itens,
    {
      uid,
      produtoId: produto.id!,
      nome: produto.nome,
      preco: produto.preco,
      custo: produto.custo,
      quantidade: 1,
    },
  ]
}

/** Soma `delta` à quantidade. Se chegar a zero, a linha é removida. */
export function alterarQuantidade(itens: ItemComanda[], uid: string, delta: number): ItemComanda[] {
  return itens
    .map((item) => (item.uid === uid ? { ...item, quantidade: item.quantidade + delta } : item))
    .filter((item) => item.quantidade > 0)
}

/** Define a quantidade de uma vez (ex.: fardo com 12). Zero ou menos remove o item; limite de 999. */
export function definirQuantidade(itens: ItemComanda[], uid: string, quantidade: number): ItemComanda[] {
  const qtd = Math.min(999, Math.floor(quantidade))
  return itens.flatMap((item) => (item.uid !== uid ? [item] : qtd > 0 ? [{ ...item, quantidade: qtd }] : []))
}

export function removerItem(itens: ItemComanda[], uid: string): ItemComanda[] {
  return itens.filter((item) => item.uid !== uid)
}

export function definirObservacao(itens: ItemComanda[], uid: string, observacao: string): ItemComanda[] {
  const texto = observacao.trim()
  return itens.map((item) => (item.uid === uid ? { ...item, observacao: texto || undefined } : item))
}

export function totalItem(item: ItemComanda): number {
  return item.preco * item.quantidade
}

export function quantidadeTotal(itens: ItemComanda[]): number {
  return itens.reduce((soma, item) => soma + item.quantidade, 0)
}

export function subtotal(itens: ItemComanda[]): number {
  return itens.reduce((soma, item) => soma + totalItem(item), 0)
}

/** Valor em centavos de um desconto/acréscimo aplicado sobre `base`. */
export function valorAjuste(base: number, ajuste?: Ajuste): number {
  if (!ajuste || ajuste.valor <= 0) return 0
  return ajuste.tipo === 'valor' ? Math.round(ajuste.valor) : percentualDe(base, ajuste.valor)
}

export interface Totais {
  subtotal: number
  desconto: number
  acrescimo: number
  total: number
}

/**
 * Calcula os totais da comanda.
 * O desconto é aplicado sobre o subtotal (nunca passa dele).
 * O acréscimo (ex.: taxa de serviço) é calculado sobre o valor já com desconto.
 */
export function calcularTotais(itens: ItemComanda[], desconto?: Ajuste, acrescimo?: Ajuste): Totais {
  const sub = subtotal(itens)
  const valorDesconto = Math.min(valorAjuste(sub, desconto), sub)
  const valorAcrescimo = valorAjuste(sub - valorDesconto, acrescimo)
  return {
    subtotal: sub,
    desconto: valorDesconto,
    acrescimo: valorAcrescimo,
    total: sub - valorDesconto + valorAcrescimo,
  }
}

/**
 * Divide o total entre `pessoas`, sem perder centavos.
 * Ex.: R$ 10,00 / 3 = [3,34, 3,33, 3,33].
 */
export function dividirConta(total: number, pessoas: number): number[] {
  const n = Math.max(1, Math.floor(pessoas))
  const base = Math.floor(total / n)
  const resto = total - base * n
  return Array.from({ length: n }, (_, i) => base + (i < resto ? 1 : 0))
}
