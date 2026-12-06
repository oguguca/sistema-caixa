import { describe, expect, it } from 'vitest'
import type { Produto } from '../../db/tipos'
import {
  adicionarItem,
  alterarQuantidade,
  calcularTotais,
  definirObservacao,
  definirQuantidade,
  dividirConta,
  quantidadeTotal,
  removerItem,
  subtotal,
} from '../comanda'

const cerveja: Produto = { id: 1, nome: 'Cerveja', categoriaId: 1, preco: 700, custo: 400, ativo: true, criadoEm: 0 }
const porcao: Produto = { id: 2, nome: 'Fritas', categoriaId: 2, preco: 3500, custo: 1000, ativo: true, criadoEm: 0 }

describe('itens da comanda', () => {
  it('soma quantidade ao lançar o mesmo produto', () => {
    let itens = adicionarItem([], cerveja, 'a')
    itens = adicionarItem(itens, cerveja, 'b')
    itens = adicionarItem(itens, porcao, 'c')
    expect(itens).toHaveLength(2)
    expect(itens[0]).toMatchObject({ uid: 'a', quantidade: 2, preco: 700, custo: 400 })
    expect(quantidadeTotal(itens)).toBe(3)
    expect(subtotal(itens)).toBe(700 * 2 + 3500)
  })

  it('cria linha nova se a existente tem observação', () => {
    let itens = adicionarItem([], cerveja, 'a')
    itens = definirObservacao(itens, 'a', 'sem gelo')
    itens = adicionarItem(itens, cerveja, 'b')
    expect(itens).toHaveLength(2)
    expect(itens[0].observacao).toBe('sem gelo')
    expect(definirObservacao(itens, 'a', '  ')[0].observacao).toBeUndefined()
  })

  it('remove a linha quando a quantidade chega a zero', () => {
    let itens = adicionarItem([], cerveja, 'a')
    itens = alterarQuantidade(itens, 'a', 2)
    expect(itens[0].quantidade).toBe(3)
    expect(alterarQuantidade(itens, 'a', -3)).toEqual([])
    expect(removerItem(itens, 'a')).toEqual([])
  })
})

describe('calcularTotais', () => {
  const itens = adicionarItem(adicionarItem([], cerveja, 'a'), porcao, 'b') // 700 + 3500 = 4200

  it('sem ajustes', () => {
    expect(calcularTotais(itens)).toEqual({ subtotal: 4200, desconto: 0, acrescimo: 0, total: 4200 })
  })

  it('desconto em reais e em percentual', () => {
    expect(calcularTotais(itens, { tipo: 'valor', valor: 200 }).total).toBe(4000)
    expect(calcularTotais(itens, { tipo: 'percentual', valor: 10 }).desconto).toBe(420)
  })

  it('desconto nunca passa do subtotal', () => {
    expect(calcularTotais(itens, { tipo: 'valor', valor: 99999 })).toMatchObject({ desconto: 4200, total: 0 })
  })

  it('taxa de serviço incide sobre o valor com desconto', () => {
    const t = calcularTotais(itens, { tipo: 'valor', valor: 200 }, { tipo: 'percentual', valor: 10 })
    expect(t).toEqual({ subtotal: 4200, desconto: 200, acrescimo: 400, total: 4400 })
  })

  it('arredonda percentuais para o centavo', () => {
    const um = adicionarItem([], { ...cerveja, preco: 1555 }, 'x')
    expect(calcularTotais(um, undefined, { tipo: 'percentual', valor: 10 }).acrescimo).toBe(156)
  })
})

describe('dividirConta', () => {
  it('divide sem perder centavos', () => {
    expect(dividirConta(1000, 3)).toEqual([334, 333, 333])
    expect(dividirConta(1000, 4)).toEqual([250, 250, 250, 250])
    expect(dividirConta(1001, 1)).toEqual([1001])
    expect(dividirConta(500, 0)).toEqual([500])
  })
})

describe('definirQuantidade', () => {
  const itens = adicionarItem(adicionarItem([], cerveja, 'a'), porcao, 'b')

  it('troca a quantidade de uma vez (fardo)', () => {
    expect(definirQuantidade(itens, 'a', 12)[0].quantidade).toBe(12)
    expect(definirQuantidade(itens, 'a', 12)[1].quantidade).toBe(1)
  })

  it('zero remove o item', () => {
    expect(definirQuantidade(itens, 'a', 0).map((i) => i.uid)).toEqual(['b'])
  })

  it('ignora casas decimais e limita a 999', () => {
    expect(definirQuantidade(itens, 'a', 2.7)[0].quantidade).toBe(2)
    expect(definirQuantidade(itens, 'a', 5000)[0].quantidade).toBe(999)
  })
})
