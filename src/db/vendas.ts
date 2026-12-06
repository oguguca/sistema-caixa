import { useLiveQuery } from 'dexie-react-hooks'
import { calcularTotais } from '../utils/comanda'
import { produtosVendidos } from '../utils/fechamento'
import { resolverPagamento, type EntradaPagamento } from '../utils/pagamento'
import { db } from './banco'
import { buscarCaixaAberto } from './caixa'
import type { Venda } from './tipos'

/**
 * Registra a venda da comanda e fecha a comanda.
 * Tudo numa transação: ou grava a venda e remove a comanda, ou não faz nada.
 */
export async function finalizarVenda(comandaId: number, entradas: EntradaPagamento[]): Promise<Venda> {
  return db.transaction('rw', db.comandas, db.vendas, db.caixas, async () => {
    const caixa = await buscarCaixaAberto()
    if (!caixa) throw new Error('Abra o caixa antes de registrar vendas.')

    const comanda = await db.comandas.get(comandaId)
    if (!comanda || comanda.itens.length === 0) throw new Error('A comanda está vazia.')

    const totais = calcularTotais(comanda.itens, comanda.desconto, comanda.acrescimo)
    const pagamento = resolverPagamento(totais.total, entradas)
    if (!pagamento.completo) throw new Error('O pagamento não cobre o total.')

    const venda: Venda = {
      caixaId: caixa.id!,
      identificacao: comanda.identificacao,
      itens: comanda.itens,
      ...totais,
      pagamentos: pagamento.pagamentos,
      recebidoDinheiro: pagamento.recebidoDinheiro,
      troco: pagamento.troco,
      criadaEm: Date.now(),
    }
    venda.id = (await db.vendas.add(venda)) as number
    await db.comandas.delete(comandaId)
    return venda
  })
}

/**
 * Cancela (estorna) uma venda do caixa aberto. O registro fica no histórico marcado como cancelado
 * e sai de todos os totais. Com `voltarParaComanda`, os itens voltam para uma comanda aberta,
 * útil para corrigir a forma de pagamento. Devolve o id da comanda criada.
 */
export async function cancelarVenda(vendaId: number, voltarParaComanda: boolean): Promise<number | undefined> {
  return db.transaction('rw', db.vendas, db.caixas, db.comandas, async () => {
    const venda = await db.vendas.get(vendaId)
    if (!venda) throw new Error('Venda não encontrada.')
    if (venda.canceladaEm) throw new Error('Esta venda já foi cancelada.')
    const caixa = await db.caixas.get(venda.caixaId)
    if (caixa?.status !== 'aberto') throw new Error('Só dá para cancelar vendas do caixa aberto.')

    await db.vendas.update(vendaId, { canceladaEm: Date.now() })
    if (!voltarParaComanda) return undefined

    // A venda guarda desconto e acréscimo em reais; na comanda eles voltam como valor fixo.
    return (await db.comandas.add({
      identificacao: venda.identificacao,
      itens: venda.itens,
      desconto: venda.desconto > 0 ? { tipo: 'valor', valor: venda.desconto } : undefined,
      acrescimo: venda.acrescimo > 0 ? { tipo: 'valor', valor: venda.acrescimo } : undefined,
      abertaEm: Date.now(),
    })) as number
  })
}

const TRINTA_DIAS = 30 * 24 * 60 * 60 * 1000

/** Ids dos produtos mais vendidos nos últimos 30 dias (vendas canceladas não contam), do mais vendido para o menos. */
export function useMaisVendidos(limite = 12): number[] {
  return (
    useLiveQuery(async () => {
      const vendas = await db.vendas.where('criadaEm').above(Date.now() - TRINTA_DIAS).toArray()
      return produtosVendidos(vendas)
        .slice(0, limite)
        .map((p) => p.produtoId)
    }, [limite]) ?? []
  )
}
