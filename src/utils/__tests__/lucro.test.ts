import { describe, expect, it } from 'vitest'
import type { ItemComanda, Venda } from '../../db/tipos'
import { calcularLucro, intervaloPeriodo } from '../lucro'

const item = (produtoId: number, nome: string, preco: number, custo: number, quantidade: number): ItemComanda => ({
  uid: `${produtoId}`,
  produtoId,
  nome,
  preco,
  custo,
  quantidade,
})

const venda = (itens: ItemComanda[], desconto = 0, acrescimo = 0): Venda => {
  const subtotal = itens.reduce((s, i) => s + i.preco * i.quantidade, 0)
  return {
    caixaId: 1,
    identificacao: 'x',
    itens,
    subtotal,
    desconto,
    acrescimo,
    total: subtotal - desconto + acrescimo,
    pagamentos: [],
    recebidoDinheiro: 0,
    troco: 0,
    criadaEm: 0,
  }
}

describe('calcularLucro', () => {
  const vendas = [
    venda([item(1, 'Cerveja', 700, 400, 2), item(2, 'Fritas', 3500, 1100, 1)]), // 4900, custo 1900
    venda([item(1, 'Cerveja', 700, 400, 1)], 100, 60), // 700 − 100 + 60 = 660, custo 400
    venda([item(3, 'Gelo', 1500, 0, 1)]), // sem custo
  ]
  const r = calcularLucro(vendas)

  it('lucro bruto = receita − custo dos produtos vendidos', () => {
    expect(r.receitaItens).toBe(4900 + 700 + 1500)
    expect(r.receita).toBe(4900 + 660 + 1500)
    expect(r.custo).toBe(1900 + 400 + 0)
    expect(r.lucroBruto).toBe(7060 - 2300)
    expect(r.margem).toBeCloseTo((4760 / 7060) * 100, 5)
    expect(r.descontos).toBe(100)
    expect(r.acrescimos).toBe(60)
  })

  it('agrupa por produto e ordena por lucro', () => {
    expect(r.porProduto.map((p) => [p.nome, p.quantidade, p.receita, p.custo, p.lucro])).toEqual([
      ['Fritas', 1, 3500, 1100, 2400],
      ['Gelo', 1, 1500, 0, 1500],
      ['Cerveja', 3, 2100, 1200, 900],
    ])
  })

  it('avisa produtos vendidos sem custo cadastrado', () => {
    expect(r.produtosSemCusto).toEqual(['Gelo'])
  })

  it('sem vendas', () => {
    expect(calcularLucro([])).toMatchObject({ receita: 0, lucroBruto: 0, porProduto: [] })
    expect(calcularLucro([]).margem).toBeNaN()
  })
})

describe('intervaloPeriodo', () => {
  const agora = new Date(2026, 10, 29, 21, 30).getTime() // 29/11/2026 21:30

  it('hoje e ontem', () => {
    expect(intervaloPeriodo('hoje', agora)).toEqual({
      inicio: new Date(2026, 10, 29).getTime(),
      fim: new Date(2026, 10, 30).getTime(),
    })
    expect(intervaloPeriodo('ontem', agora)).toEqual({
      inicio: new Date(2026, 10, 28).getTime(),
      fim: new Date(2026, 10, 29).getTime(),
    })
  })

  it('últimos 7 dias incluem hoje', () => {
    expect(intervaloPeriodo('7dias', agora).inicio).toBe(new Date(2026, 10, 23).getTime())
  })

  it('este mês e mês passado (virada de ano)', () => {
    expect(intervaloPeriodo('mes', agora).inicio).toBe(new Date(2026, 10, 1).getTime())
    const janeiro = new Date(2027, 0, 10).getTime()
    expect(intervaloPeriodo('mesPassado', janeiro)).toEqual({
      inicio: new Date(2026, 11, 1).getTime(),
      fim: new Date(2027, 0, 1).getTime(),
    })
  })
})

describe('calcularLucro com venda cancelada', () => {
  it('ignora a venda cancelada', () => {
    const cancelada = { ...venda([item(1, 'Cerveja', 700, 400, 5)]), canceladaEm: 1 }
    const r = calcularLucro([venda([item(1, 'Cerveja', 700, 400, 1)]), cancelada])
    expect(r.receita).toBe(700)
    expect(r.quantidadeVendas).toBe(1)
  })
})
