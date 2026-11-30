import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../banco'
import { custoAnterior, salvarCompra } from '../compras'

let produtoId: number

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
  produtoId = (await db.produtos.add({
    nome: 'Lata',
    categoriaId: 1,
    preco: 700,
    custo: 350,
    ativo: true,
    criadoEm: 0,
  })) as number
})

const base = {
  data: 1000,
  quantidadeEmbalagens: 1,
  unidadesPorEmbalagem: 12,
  valorPago: 4800,
  frete: 0,
  gelo: 0,
  embalagem: 0,
  taxaMaquininha: 0,
}

describe('compras', () => {
  it('calcula custo unitário e atualiza o produto quando pedido', async () => {
    const compra = await salvarCompra({ ...base, produtoId }, true)
    expect(compra.custoUnitario).toBe(400)
    expect((await db.produtos.get(produtoId))?.custo).toBe(400)
  })

  it('não mexe no produto quando não pedido', async () => {
    await salvarCompra({ ...base, produtoId }, false)
    expect((await db.produtos.get(produtoId))?.custo).toBe(350)
  })

  it('valida quantidade e valor', async () => {
    await expect(salvarCompra({ ...base, produtoId, quantidadeEmbalagens: 0 }, false)).rejects.toThrow(/quantidade/)
    await expect(salvarCompra({ ...base, produtoId, valorPago: 0 }, false)).rejects.toThrow(/valor pago/)
  })

  it('encontra o custo da compra anterior do mesmo produto', async () => {
    const a = await salvarCompra({ ...base, produtoId, data: 1000 }, false)
    const b = await salvarCompra({ ...base, produtoId, data: 2000, valorPago: 5400 }, false)
    const todas = await db.compras.toArray()
    expect(custoAnterior(todas, b)).toBe(a.custoUnitario)
    expect(custoAnterior(todas, a)).toBeUndefined()
  })
})
