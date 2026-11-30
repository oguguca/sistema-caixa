import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db } from '../banco'
import { carregarExemplos, linhasDeExemplo } from '../seed'

describe('dados de exemplo', () => {
  it('carrega produtos e categorias com cor, sem duplicar ao repetir', async () => {
    const total = linhasDeExemplo().length
    expect(await carregarExemplos()).toEqual({ criados: total, atualizados: 0 })
    expect(await carregarExemplos()).toEqual({ criados: 0, atualizados: total })
    expect(await db.produtos.count()).toBe(total)
    const categorias = await db.categorias.toArray()
    expect(categorias.every((c) => c.cor)).toBe(true)
  })

  it('exemplos têm preço maior que o custo', () => {
    for (const p of linhasDeExemplo()) expect(p.preco).toBeGreaterThan(p.custo)
  })
})
