import { describe, expect, it } from 'vitest'
import {
  formatarMoeda,
  formatarPercentual,
  formatarValor,
  lerMoeda,
  lerPercentual,
  percentualDe,
} from '../dinheiro'

describe('formatarMoeda', () => {
  it('formata centavos em reais no padrão pt-BR', () => {
    expect(formatarMoeda(123456)).toBe('R$ 1.234,56')
    expect(formatarMoeda(0)).toBe('R$ 0,00')
    expect(formatarMoeda(5)).toBe('R$ 0,05')
    expect(formatarMoeda(-1050)).toBe('-R$ 10,50')
  })

  it('formatarValor omite o símbolo', () => {
    expect(formatarValor(123456)).toBe('1.234,56')
    expect(formatarValor(-1050)).toBe('-10,50')
  })
})

describe('lerMoeda', () => {
  it('lê formatos comuns', () => {
    expect(lerMoeda('12,50')).toBe(1250)
    expect(lerMoeda('12.50')).toBe(1250)
    expect(lerMoeda('12.5')).toBe(1250)
    expect(lerMoeda('1.234,56')).toBe(123456)
    expect(lerMoeda('1.234')).toBe(123400)
    expect(lerMoeda('R$ 8')).toBe(800)
    expect(lerMoeda('0,1')).toBe(10)
  })

  it('evita erro de ponto flutuante', () => {
    expect(lerMoeda('0,29')).toBe(29)
    expect(lerMoeda('1,15')).toBe(115)
    expect(lerMoeda('4,35')).toBe(435)
  })

  it('retorna null para texto inválido', () => {
    expect(lerMoeda('')).toBeNull()
    expect(lerMoeda('abc')).toBeNull()
    expect(lerMoeda('12,5,0')).toBeNull()
  })
})

describe('percentuais', () => {
  it('percentualDe arredonda para o centavo', () => {
    expect(percentualDe(1000, 10)).toBe(100)
    expect(percentualDe(1555, 10)).toBe(156)
    expect(percentualDe(999, 12.5)).toBe(125)
  })

  it('lerPercentual aceita vírgula e símbolo', () => {
    expect(lerPercentual('10')).toBe(10)
    expect(lerPercentual('12,5%')).toBe(12.5)
    expect(lerPercentual('x')).toBeNull()
  })

  it('formatarPercentual', () => {
    expect(formatarPercentual(12.345)).toBe('12,3%')
    expect(formatarPercentual(40)).toBe('40%')
    expect(formatarPercentual(Infinity)).toBe('—')
  })
})
