import { describe, expect, it } from 'vitest'
import {
  classificarMargem,
  custoTotalCompra,
  custoUnitario,
  lucroUnitario,
  margem,
  markup,
  precoParaMargem,
  precoParaMarkup,
  precosArredondados,
  totalUnidades,
} from '../precificacao'

describe('custo da compra', () => {
  it('fardo com 12 latas por R$ 48,00 → R$ 4,00 a unidade', () => {
    expect(custoUnitario({ quantidadeEmbalagens: 1, unidadesPorEmbalagem: 12, valorPago: 4800 })).toBe(400)
  })

  it('soma custos extras e divide por todas as unidades', () => {
    const compra = { quantidadeEmbalagens: 2, unidadesPorEmbalagem: 12, valorPago: 9600, frete: 1000, gelo: 500, embalagem: 100 }
    expect(totalUnidades(compra)).toBe(24)
    expect(custoTotalCompra(compra)).toBe(11200)
    expect(custoUnitario(compra)).toBe(467) // 112,00 / 24 = 4,666...
  })

  it('sem unidades o custo é zero', () => {
    expect(custoUnitario({ quantidadeEmbalagens: 0, unidadesPorEmbalagem: 12, valorPago: 4800 })).toBe(0)
  })
})

describe('margem e markup', () => {
  it('custo 4,00 e preço 7,00', () => {
    expect(lucroUnitario(700, 400)).toBe(300)
    expect(margem(700, 400)).toBeCloseTo(42.857, 2)
    expect(markup(700, 400)).toBe(75)
  })

  it('taxa da maquininha reduz o lucro', () => {
    // 3% de 10,00 = 0,30
    expect(lucroUnitario(1000, 500, 3)).toBe(470)
    expect(margem(1000, 500, 3)).toBe(47)
    expect(markup(1000, 500, 3)).toBe(94)
  })

  it('casos-limite', () => {
    expect(margem(0, 400)).toBeNaN()
    expect(markup(700, 0)).toBe(Infinity)
    expect(margem(300, 400)).toBeLessThan(0)
  })
})

describe('preço a partir da margem (ajuste nos dois sentidos)', () => {
  it('margem 40% sobre custo 4,00 → 6,67', () => {
    const preco = precoParaMargem(400, 40)!
    expect(preco).toBe(667)
    expect(margem(preco, 400)).toBeCloseTo(40, 0)
  })

  it('cobre a taxa da maquininha', () => {
    const preco = precoParaMargem(400, 40, 5)!
    expect(preco).toBe(727)
    expect(margem(preco, 400, 5)).toBeCloseTo(40, 0)
  })

  it('margem + taxa ≥ 100% é impossível', () => {
    expect(precoParaMargem(400, 100)).toBeNull()
    expect(precoParaMargem(400, 97, 3)).toBeNull()
  })

  it('preço a partir do markup', () => {
    expect(precoParaMarkup(400, 75)).toBe(700)
    expect(markup(precoParaMarkup(400, 75, 3)!, 400, 3)).toBeCloseTo(75, 0)
  })
})

describe('precosArredondados', () => {
  it('sugere ,50 / ,90 / inteiro acima do preço', () => {
    expect(precosArredondados(742)).toEqual([750, 790, 800])
    expect(precosArredondados(667)).toEqual([690, 700])
    expect(precosArredondados(795)).toEqual([800, 890])
    expect(precosArredondados(800)).toEqual([800, 890])
    expect(precosArredondados(0)).toEqual([])
  })
})

describe('classificarMargem', () => {
  it('vermelho abaixo de 20, amarelo até 35, verde acima', () => {
    expect(classificarMargem(10, 20, 35)).toBe('baixa')
    expect(classificarMargem(20, 20, 35)).toBe('media')
    expect(classificarMargem(34.9, 20, 35)).toBe('media')
    expect(classificarMargem(35, 20, 35)).toBe('boa')
    expect(classificarMargem(NaN, 20, 35)).toBe('baixa')
  })
})
