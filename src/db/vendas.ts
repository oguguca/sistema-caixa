import { calcularTotais } from '../utils/comanda'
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
