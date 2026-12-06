import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../banco'
import { abrirCaixa, contarMovimentacao, fecharCaixa, limparMovimentacao, registrarMovimento } from '../caixa'
import { criarComanda } from '../comandas'
import { salvarConfig } from '../config'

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

describe('limparMovimentacao', () => {
  it('apaga vendas, caixas, movimentos e comandas, mas mantém produtos, compras e ajustes', async () => {
    const antigo = await abrirCaixa(0)
    await registrarMovimento('sangria', 1000)
    await fecharCaixa(antigo, 0)
    await abrirCaixa(5000)
    await criarComanda('Mesa 1')
    await db.vendas.add({
      caixaId: antigo,
      identificacao: 'x',
      itens: [],
      subtotal: 0,
      desconto: 0,
      acrescimo: 0,
      total: 0,
      pagamentos: [],
      recebidoDinheiro: 0,
      troco: 0,
      criadaEm: 0,
    })
    await db.produtos.add({ nome: 'Cerveja', categoriaId: 1, preco: 700, custo: 400, ativo: true, criadoEm: 0 })
    await salvarConfig({ margemPadrao: 50 })

    expect(await contarMovimentacao()).toEqual({ vendas: 1, caixas: 2, movimentos: 1, comandas: 1 })
    await limparMovimentacao()
    expect(await contarMovimentacao()).toEqual({ vendas: 0, caixas: 0, movimentos: 0, comandas: 0 })
    expect(await db.produtos.count()).toBe(1)
    expect(await db.config.count()).toBe(1)
  })
})
