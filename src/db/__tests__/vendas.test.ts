import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../banco'
import { abrirCaixa, fecharCaixa } from '../caixa'
import { criarComanda, definirAjustes, lancarProduto } from '../comandas'
import type { Produto } from '../tipos'
import { cancelarVenda, finalizarVenda } from '../vendas'

const cerveja: Produto = { id: 1, nome: 'Cerveja', categoriaId: 1, preco: 700, custo: 400, ativo: true, criadoEm: 0 }

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('finalizarVenda', () => {
  it('exige caixa aberto', async () => {
    const id = await criarComanda()
    await lancarProduto(id, cerveja)
    await expect(finalizarVenda(id, [{ forma: 'pix', valor: 700 }])).rejects.toThrow(/Abra o caixa/)
    expect(await db.comandas.count()).toBe(1)
  })

  it('não permite abrir dois caixas', async () => {
    await abrirCaixa(10000)
    await expect(abrirCaixa(0)).rejects.toThrow(/aberto/)
  })

  it('registra a venda com troco e remove a comanda', async () => {
    const caixaId = await abrirCaixa(10000)
    const id = await criarComanda('Mesa 1')
    await lancarProduto(id, cerveja)
    await lancarProduto(id, cerveja)

    const venda = await finalizarVenda(id, [{ forma: 'dinheiro', valor: 2000 }])
    expect(venda).toMatchObject({
      caixaId,
      identificacao: 'Mesa 1',
      total: 1400,
      recebidoDinheiro: 2000,
      troco: 600,
      pagamentos: [{ forma: 'dinheiro', valor: 1400 }],
    })
    expect(await db.vendas.count()).toBe(1)
    expect(await db.comandas.count()).toBe(0)
  })

  it('recusa pagamento incompleto sem gravar nada', async () => {
    await abrirCaixa(0)
    const id = await criarComanda()
    await lancarProduto(id, cerveja)
    await expect(finalizarVenda(id, [{ forma: 'dinheiro', valor: 500 }])).rejects.toThrow(/não cobre/)
    expect(await db.vendas.count()).toBe(0)
    expect(await db.comandas.count()).toBe(1)
  })
})

describe('cancelarVenda', () => {
  async function vender() {
    await abrirCaixa(0)
    const id = await criarComanda('Mesa 3')
    await lancarProduto(id, cerveja)
    await lancarProduto(id, cerveja)
    await definirAjustes(id, { desconto: { tipo: 'percentual', valor: 10 } })
    return finalizarVenda(id, [{ forma: 'pix', valor: 1260 }])
  }

  it('marca a venda como cancelada sem apagar o registro', async () => {
    const venda = await vender()
    await cancelarVenda(venda.id!, false)
    const gravada = await db.vendas.get(venda.id!)
    expect(gravada?.canceladaEm).toBeTypeOf('number')
    expect(await db.comandas.count()).toBe(0)
  })

  it('pode devolver os itens para uma comanda, com o desconto em reais', async () => {
    const venda = await vender()
    const comandaId = await cancelarVenda(venda.id!, true)
    const comanda = await db.comandas.get(comandaId!)
    expect(comanda?.identificacao).toBe('Mesa 3')
    expect(comanda?.itens).toHaveLength(1)
    expect(comanda?.itens[0].quantidade).toBe(2)
    expect(comanda?.desconto).toEqual({ tipo: 'valor', valor: 140 })
    expect(comanda?.acrescimo).toBeUndefined()
  })

  it('não cancela duas vezes', async () => {
    const venda = await vender()
    await cancelarVenda(venda.id!, false)
    await expect(cancelarVenda(venda.id!, false)).rejects.toThrow(/já foi cancelada/)
  })

  it('não cancela venda de caixa já fechado', async () => {
    const venda = await vender()
    await fecharCaixa(venda.caixaId, 0)
    await expect(cancelarVenda(venda.id!, false)).rejects.toThrow(/caixa aberto/)
  })
})
