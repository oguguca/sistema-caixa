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

describe('fecharCaixa', () => {
  it('grava contado, esperado e total, e libera abrir outro', async () => {
    const { fecharCaixa } = await import('../caixa')
    const caixaId = await abrirCaixa(10000)
    await registrarMovimento('sangria', 2000)
    await fecharCaixa(caixaId, 7900)
    const caixa = await db.caixas.get(caixaId)
    expect(caixa).toMatchObject({ status: 'fechado', valorContado: 7900, valorEsperado: 8000, totalVendido: 0 })
    await expect(fecharCaixa(caixaId, 0)).rejects.toThrow(/não está aberto/)
    await expect(abrirCaixa(0)).resolves.toBeTypeOf('number')
  })
})
