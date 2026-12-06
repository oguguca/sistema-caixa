import { describe, expect, it } from 'vitest'
import type { Caixa, ItemComanda, Movimento, Venda } from '../../db/tipos'
import { calcularFechamento, conferir } from '../fechamento'

const caixa: Caixa = { id: 1, status: 'aberto', abertoEm: 0, fundoInicial: 10000 }

const item = (produtoId: number, nome: string, preco: number, quantidade: number): ItemComanda => ({
  uid: `${produtoId}-${quantidade}`,
  produtoId,
  nome,
  preco,
  custo: 0,
  quantidade,
})

function venda(parcial: Partial<Venda>): Venda {
  return {
    caixaId: 1,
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
    ...parcial,
  }
}

const vendas: Venda[] = [
  // Dinheiro: total 49, recebeu 50, troco 1
  venda({
    itens: [item(1, 'Cerveja', 700, 2), item(2, 'Fritas', 3500, 1)],
    subtotal: 4900,
    total: 4900,
    pagamentos: [{ forma: 'dinheiro', valor: 4900 }],
    recebidoDinheiro: 5000,
    troco: 100,
  }),
  // Pix com taxa de serviço
  venda({
    itens: [item(1, 'Cerveja', 700, 3)],
    subtotal: 2100,
    acrescimo: 210,
    total: 2310,
    pagamentos: [{ forma: 'pix', valor: 2310 }],
  }),
  // Dividido: débito + dinheiro, com desconto
  venda({
    itens: [item(3, 'Gin', 2800, 1)],
    subtotal: 2800,
    desconto: 300,
    total: 2500,
    pagamentos: [
      { forma: 'dinheiro', valor: 1000 },
      { forma: 'debito', valor: 1500 },
    ],
    recebidoDinheiro: 2000,
    troco: 1000,
  }),
]

const movimentos: Movimento[] = [
  { caixaId: 1, tipo: 'sangria', valor: 3000, criadoEm: 0 },
  { caixaId: 1, tipo: 'suprimento', valor: 500, criadoEm: 0 },
]

describe('calcularFechamento', () => {
  const r = calcularFechamento(caixa, vendas, movimentos)

  it('totais de vendas', () => {
    expect(r.quantidadeVendas).toBe(3)
    expect(r.totalVendido).toBe(4900 + 2310 + 2500)
    expect(r.ticketMedio).toBe(Math.round(9710 / 3))
    expect(r.descontos).toBe(300)
    expect(r.acrescimos).toBe(210)
  })

  it('total por forma de pagamento', () => {
    expect(r.porForma).toEqual({ dinheiro: 5900, pix: 2310, debito: 1500, credito: 0 })
  })

  it('dinheiro esperado = fundo + recebido − trocos − sangrias + suprimentos', () => {
    expect(r.recebidoDinheiro).toBe(7000)
    expect(r.trocos).toBe(1100)
    expect(r.dinheiroEsperado).toBe(10000 + 7000 - 1100 - 3000 + 500)
    // Conferência: deve bater com fundo + vendas em dinheiro − sangrias + suprimentos
    expect(r.dinheiroEsperado).toBe(10000 + r.porForma.dinheiro - 3000 + 500)
  })

  it('produtos mais vendidos: por quantidade, empate desfeito pelo valor', () => {
    expect(r.maisVendidos.map((p) => [p.nome, p.quantidade, p.total])).toEqual([
      ['Cerveja', 5, 3500],
      ['Fritas', 1, 3500],
      ['Gin', 1, 2800],
    ])
  })

  it('caixa sem vendas', () => {
    const vazio = calcularFechamento(caixa, [], [])
    expect(vazio).toMatchObject({ quantidadeVendas: 0, ticketMedio: 0, dinheiroEsperado: 10000, maisVendidos: [] })
  })
})

describe('conferir', () => {
  it('classifica sobra, falta e confere', () => {
    expect(conferir(10000, 10000)).toEqual({ diferenca: 0, situacao: 'confere' })
    expect(conferir(10500, 10000)).toEqual({ diferenca: 500, situacao: 'sobra' })
    expect(conferir(9800, 10000)).toEqual({ diferenca: -200, situacao: 'falta' })
  })
})

describe('vendas canceladas no fechamento', () => {
  const valida = venda({
    itens: [item(1, 'Cerveja', 700, 1)],
    subtotal: 700,
    total: 700,
    pagamentos: [{ forma: 'dinheiro', valor: 700 }],
    recebidoDinheiro: 1000,
    troco: 300,
  })
  const cancelada = venda({
    itens: [item(2, 'Fritas', 3500, 1)],
    subtotal: 3500,
    total: 3500,
    pagamentos: [{ forma: 'dinheiro', valor: 3500 }],
    recebidoDinheiro: 5000,
    troco: 1500,
    canceladaEm: 1,
  })
  const r = calcularFechamento(caixa, [valida, cancelada], [])

  it('ficam fora dos totais, das formas, da gaveta e dos mais vendidos', () => {
    expect(r.totalVendido).toBe(700)
    expect(r.quantidadeVendas).toBe(1)
    expect(r.porForma.dinheiro).toBe(700)
    expect(r.dinheiroEsperado).toBe(10000 + 1000 - 300)
    expect(r.maisVendidos.map((p) => p.nome)).toEqual(['Cerveja'])
  })

  it('são contadas à parte', () => {
    expect(r.quantidadeCanceladas).toBe(1)
    expect(r.totalCancelado).toBe(3500)
  })
})
