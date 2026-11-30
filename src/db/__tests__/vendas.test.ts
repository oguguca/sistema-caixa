import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../banco'
import { abrirCaixa } from '../caixa'
import { criarComanda, lancarProduto } from '../comandas'
import type { Produto } from '../tipos'
import { finalizarVenda } from '../vendas'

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
