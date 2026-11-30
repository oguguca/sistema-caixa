import { describe, expect, it } from 'vitest'
import { resolverPagamento } from '../pagamento'

describe('resolverPagamento', () => {
  it('dinheiro com troco', () => {
    const r = resolverPagamento(4900, [{ forma: 'dinheiro', valor: 5000 }])
    expect(r).toEqual({
      pagamentos: [{ forma: 'dinheiro', valor: 4900 }],
      recebidoDinheiro: 5000,
      troco: 100,
      falta: 0,
      excedente: 0,
      completo: true,
    })
  })

  it('dinheiro insuficiente mostra quanto falta', () => {
    const r = resolverPagamento(4900, [{ forma: 'dinheiro', valor: 2000 }])
    expect(r).toMatchObject({ troco: 0, falta: 2900, completo: false })
  })

  it('valor exato não tem troco', () => {
    expect(resolverPagamento(4900, [{ forma: 'dinheiro', valor: 4900 }])).toMatchObject({ troco: 0, completo: true })
  })

  it('soma várias entradas de dinheiro (cédulas)', () => {
    const r = resolverPagamento(6500, [
      { forma: 'dinheiro', valor: 5000 },
      { forma: 'dinheiro', valor: 2000 },
    ])
    expect(r).toMatchObject({ recebidoDinheiro: 7000, troco: 500, completo: true })
  })

  it('pix integral', () => {
    const r = resolverPagamento(4900, [{ forma: 'pix', valor: 4900 }])
    expect(r).toMatchObject({ pagamentos: [{ forma: 'pix', valor: 4900 }], troco: 0, completo: true })
  })

  it('dividido entre cartão e dinheiro: troco só sobre a parte em dinheiro', () => {
    const r = resolverPagamento(10000, [
      { forma: 'debito', valor: 6000 },
      { forma: 'dinheiro', valor: 5000 },
    ])
    expect(r.pagamentos).toEqual([
      { forma: 'dinheiro', valor: 4000 },
      { forma: 'debito', valor: 6000 },
    ])
    expect(r).toMatchObject({ recebidoDinheiro: 5000, troco: 1000, completo: true })
  })

  it('cartão acima do total é excedente, não troco', () => {
    const r = resolverPagamento(4900, [{ forma: 'credito', valor: 5000 }])
    expect(r).toMatchObject({ excedente: 100, troco: 0, completo: false })
  })

  it('sem pagamentos falta o total; total zero já está completo', () => {
    expect(resolverPagamento(1000, [])).toMatchObject({ falta: 1000, completo: false })
    expect(resolverPagamento(0, [])).toMatchObject({ falta: 0, completo: true, pagamentos: [] })
  })
})
