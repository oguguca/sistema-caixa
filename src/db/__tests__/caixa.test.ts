import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../banco'
import { abrirCaixa, registrarMovimento } from '../caixa'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('movimentos de caixa', () => {
  it('exige caixa aberto', async () => {
    await expect(registrarMovimento('sangria', 1000)).rejects.toThrow(/Abra o caixa/)
  })

  it('recusa valor zero', async () => {
    await abrirCaixa(0)
    await expect(registrarMovimento('suprimento', 0)).rejects.toThrow(/maior que zero/)
  })

  it('registra no caixa aberto', async () => {
    const caixaId = await abrirCaixa(10000)
    await registrarMovimento('sangria', 5000, '  depósito ')
    await registrarMovimento('suprimento', 2000)
    const lista = await db.movimentos.where('caixaId').equals(caixaId).toArray()
    expect(lista.map((m) => [m.tipo, m.valor, m.motivo])).toEqual([
      ['sangria', 5000, 'depósito'],
      ['suprimento', 2000, undefined],
    ])
  })
})
