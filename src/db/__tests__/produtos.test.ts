import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../banco'
import {
  criarCategoria,
  excluirCategoria,
  excluirProdutos,
  exportarProdutos,
  importarProdutos,
  lerJsonProdutos,
  moverCategoria,
  salvarProduto,
} from '../produtos'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('categorias', () => {
  it('cria em ordem e reordena', async () => {
    const a = await criarCategoria('Cervejas')
    const b = await criarCategoria('Porções')
    await moverCategoria(b, -1)
    const lista = await db.categorias.orderBy('ordem').toArray()
    expect(lista.map((c) => c.id)).toEqual([b, a])
  })

  it('não exclui categoria com produtos', async () => {
    const id = await criarCategoria('Cervejas')
    await salvarProduto({ nome: 'Lata', categoriaId: id, preco: 700, custo: 400, ativo: true, criadoEm: 0 })
    await expect(excluirCategoria(id)).rejects.toThrow(/1 produto/)
  })
})

describe('produtos', () => {
  it('impede código repetido', async () => {
    const id = await criarCategoria('Cervejas')
    await salvarProduto({ nome: 'A', categoriaId: id, preco: 1, custo: 0, codigo: 'X', ativo: true, criadoEm: 0 })
    await expect(
      salvarProduto({ nome: 'B', categoriaId: id, preco: 1, custo: 0, codigo: 'X', ativo: true, criadoEm: 0 }),
    ).rejects.toThrow(/já é usado/)
  })

  it('importa criando categorias e atualiza pelo nome', async () => {
    const r1 = await importarProdutos([
      { nome: 'Lata', categoria: 'Cervejas', preco: 700, custo: 400, ativo: true },
      { nome: 'Fritas', categoria: 'Porções', preco: 3000, custo: 1000, ativo: true },
    ])
    expect(r1).toEqual({ criados: 2, atualizados: 0 })

    const r2 = await importarProdutos([{ nome: 'lata', categoria: 'cervejas', preco: 750, custo: 400, ativo: true }])
    expect(r2).toEqual({ criados: 0, atualizados: 1 })
    expect(await db.categorias.count()).toBe(2)

    const exportados = await exportarProdutos()
    expect(exportados.find((p) => p.nome === 'lata')?.preco).toBe(750)
  })

  it('valida JSON de produtos', () => {
    expect(lerJsonProdutos('{"produtos":[{"nome":"A","preco":100}]}')[0]).toMatchObject({
      nome: 'A',
      categoria: 'Sem categoria',
      custo: 0,
      ativo: true,
    })
    expect(() => lerJsonProdutos('{"produtos":[{"nome":"A","preco":1.5}]}')).toThrow(/preço/)
    expect(() => lerJsonProdutos('{}')).toThrow()
  })
})

describe('excluirProdutos', () => {
  it('apaga vários produtos de uma vez e mantém os outros', async () => {
    const cat = await criarCategoria('Bebidas')
    const base = { categoriaId: cat, preco: 500, custo: 200, ativo: true, criadoEm: 0 }
    const a = await salvarProduto({ ...base, nome: 'A' })
    const b = await salvarProduto({ ...base, nome: 'B' })
    const c = await salvarProduto({ ...base, nome: 'C' })

    expect(await excluirProdutos([a, c])).toBe(2)
    expect((await db.produtos.toArray()).map((p) => p.id)).toEqual([b])
  })

  it('lista vazia não faz nada', async () => {
    expect(await excluirProdutos([])).toBe(0)
  })
})
