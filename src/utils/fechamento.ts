import type { Caixa, FormaPagamento, Movimento, Venda } from '../db/tipos'

export interface ProdutoVendido {
  produtoId: number
  nome: string
  quantidade: number
  total: number
}

export interface ResumoCaixa {
  quantidadeVendas: number
  /** Soma dos totais das vendas (já com descontos e acréscimos). */
  totalVendido: number
  ticketMedio: number
  descontos: number
  acrescimos: number
  porForma: Record<FormaPagamento, number>
  fundoInicial: number
  /** Dinheiro entregue pelos clientes (antes do troco). */
  recebidoDinheiro: number
  trocos: number
  sangrias: number
  suprimentos: number
  /** Fundo + recebido em dinheiro − trocos − sangrias + suprimentos. */
  dinheiroEsperado: number
  maisVendidos: ProdutoVendido[]
  /** Vendas canceladas (estornos), que não entram nos números acima. */
  quantidadeCanceladas: number
  totalCancelado: number
}

const somar = <T>(lista: T[], valor: (item: T) => number) => lista.reduce((s, item) => s + valor(item), 0)

/** Só as vendas válidas: canceladas não contam em nenhum total. */
export const vendasValidas = (vendas: Venda[]) => vendas.filter((v) => !v.canceladaEm)

/** Agrupa os itens vendidos por produto, do mais vendido para o menos vendido. */
export function produtosVendidos(vendas: Venda[]): ProdutoVendido[] {
  const mapa = new Map<number, ProdutoVendido>()
  for (const venda of vendasValidas(vendas)) {
    for (const item of venda.itens) {
      const atual = mapa.get(item.produtoId) ?? { produtoId: item.produtoId, nome: item.nome, quantidade: 0, total: 0 }
      atual.quantidade += item.quantidade
      atual.total += item.preco * item.quantidade
      atual.nome = item.nome
      mapa.set(item.produtoId, atual)
    }
  }
  return [...mapa.values()].sort((a, b) => b.quantidade - a.quantidade || b.total - a.total)
}

export function calcularFechamento(caixa: Caixa, todas: Venda[], movimentos: Movimento[]): ResumoCaixa {
  const vendas = vendasValidas(todas)
  const canceladas = todas.filter((v) => v.canceladaEm)
  const totalVendido = somar(vendas, (v) => v.total)
  const porForma: Record<FormaPagamento, number> = { dinheiro: 0, pix: 0, debito: 0, credito: 0 }
  for (const venda of vendas) for (const p of venda.pagamentos) porForma[p.forma] += p.valor

  const recebidoDinheiro = somar(vendas, (v) => v.recebidoDinheiro)
  const trocos = somar(vendas, (v) => v.troco)
  const sangrias = somar(
    movimentos.filter((m) => m.tipo === 'sangria'),
    (m) => m.valor,
  )
  const suprimentos = somar(
    movimentos.filter((m) => m.tipo === 'suprimento'),
    (m) => m.valor,
  )

  return {
    quantidadeVendas: vendas.length,
    totalVendido,
    ticketMedio: vendas.length ? Math.round(totalVendido / vendas.length) : 0,
    descontos: somar(vendas, (v) => v.desconto),
    acrescimos: somar(vendas, (v) => v.acrescimo),
    porForma,
    fundoInicial: caixa.fundoInicial,
    recebidoDinheiro,
    trocos,
    sangrias,
    suprimentos,
    dinheiroEsperado: caixa.fundoInicial + recebidoDinheiro - trocos - sangrias + suprimentos,
    maisVendidos: produtosVendidos(vendas),
    quantidadeCanceladas: canceladas.length,
    totalCancelado: somar(canceladas, (v) => v.total),
  }
}

export type SituacaoConferencia = 'confere' | 'sobra' | 'falta'

/** Compara o dinheiro contado com o esperado. Diferença positiva = sobra. */
export function conferir(contado: number, esperado: number): { diferenca: number; situacao: SituacaoConferencia } {
  const diferenca = contado - esperado
  return { diferenca, situacao: diferenca === 0 ? 'confere' : diferenca > 0 ? 'sobra' : 'falta' }
}
