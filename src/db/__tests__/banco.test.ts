import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { BancoCaixa } from '../banco'

describe('banco local', () => {
  it('grava e lê produtos e categorias', async () => {
    const banco = new BancoCaixa('teste-banco')
    const categoriaId = (await banco.categorias.add({ nome: 'Cervejas', ordem: 1 })) as number
    await banco.produtos.add({
      nome: 'Lata 350ml',
      categoriaId,
      preco: 700,
      custo: 400,
      ativo: true,
      criadoEm: Date.now(),
    })
    const produtos = await banco.produtos.where('categoriaId').equals(categoriaId).toArray()
    expect(produtos).toHaveLength(1)
    expect(produtos[0].preco).toBe(700)
    await banco.delete()
  })
})
