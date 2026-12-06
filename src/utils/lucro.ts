import type { Venda } from '../db/tipos'
import { vendasValidas } from './fechamento'

export interface LucroProduto {
  produtoId: number
  nome: string
  quantidade: number
  /** Preço × quantidade (antes de descontos/acréscimos da comanda). */
  receita: number
  custo: number
  lucro: number
  /** Margem em %. NaN se a receita for zero. */
  margem: number
}

export interface RelatorioLucro {
  quantidadeVendas: number
  /** Soma dos itens a preço de tabela. */
  receitaItens: number
  descontos: number
  acrescimos: number
  /** O que de fato entrou: itens − descontos + acréscimos. */
  receita: number
  /** Custo dos produtos vendidos (custo gravado na hora da venda). */
  custo: number
  lucroBruto: number
  margem: number
  porProduto: LucroProduto[]
  /** Produtos vendidos que estavam com custo zero (lucro superestimado). */
  produtosSemCusto: string[]
}

/** Lucro bruto = vendas − custo dos produtos vendidos. */
export function calcularLucro(vendas: Venda[]): RelatorioLucro {
  const mapa = new Map<number, LucroProduto>()
  const semCusto = new Set<string>()
  let receitaItens = 0
  let custo = 0
  let descontos = 0
  let acrescimos = 0
  let receita = 0

  for (const venda of vendasValidas(vendas)) {
    descontos += venda.desconto
    acrescimos += venda.acrescimo
    receita += venda.total
    for (const item of venda.itens) {
      const receitaItem = item.preco * item.quantidade
      const custoItem = item.custo * item.quantidade
      receitaItens += receitaItem
      custo += custoItem
      if (item.custo === 0) semCusto.add(item.nome)
      const linha = mapa.get(item.produtoId) ?? {
        produtoId: item.produtoId,
        nome: item.nome,
        quantidade: 0,
        receita: 0,
        custo: 0,
        lucro: 0,
        margem: NaN,
      }
      linha.quantidade += item.quantidade
      linha.receita += receitaItem
      linha.custo += custoItem
      linha.nome = item.nome
      mapa.set(item.produtoId, linha)
    }
  }

  const porProduto = [...mapa.values()]
    .map((l) => ({ ...l, lucro: l.receita - l.custo, margem: l.receita ? ((l.receita - l.custo) / l.receita) * 100 : NaN }))
    .sort((a, b) => b.lucro - a.lucro)

  const lucroBruto = receita - custo
  return {
    quantidadeVendas: vendasValidas(vendas).length,
    receitaItens,
    descontos,
    acrescimos,
    receita,
    custo,
    lucroBruto,
    margem: receita ? (lucroBruto / receita) * 100 : NaN,
    porProduto,
    produtosSemCusto: [...semCusto].sort(),
  }
}

export type Periodo = 'hoje' | 'ontem' | '7dias' | '30dias' | 'mes' | 'mesPassado' | 'personalizado'

export const PERIODOS: { id: Periodo; rotulo: string }[] = [
  { id: 'hoje', rotulo: 'Hoje' },
  { id: 'ontem', rotulo: 'Ontem' },
  { id: '7dias', rotulo: '7 dias' },
  { id: '30dias', rotulo: '30 dias' },
  { id: 'mes', rotulo: 'Este mês' },
  { id: 'mesPassado', rotulo: 'Mês passado' },
  { id: 'personalizado', rotulo: 'Escolher datas' },
]

/** Intervalo [inicio, fim) em ms para um período pré-definido. */
export function intervaloPeriodo(periodo: Exclude<Periodo, 'personalizado'>, agora = Date.now()): { inicio: number; fim: number } {
  // setDate cuida de meses de tamanhos diferentes e de horário de verão.
  const dia = (deslocamento: number) => {
    const d = new Date(agora)
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() + deslocamento)
    return d.getTime()
  }
  const hoje = new Date(agora)
  const inicioMes = (deslocamento: number) => new Date(hoje.getFullYear(), hoje.getMonth() + deslocamento, 1).getTime()

  switch (periodo) {
    case 'hoje':
      return { inicio: dia(0), fim: dia(1) }
    case 'ontem':
      return { inicio: dia(-1), fim: dia(0) }
    case '7dias':
      return { inicio: dia(-6), fim: dia(1) }
    case '30dias':
      return { inicio: dia(-29), fim: dia(1) }
    case 'mes':
      return { inicio: inicioMes(0), fim: dia(1) }
    case 'mesPassado':
      return { inicio: inicioMes(-1), fim: inicioMes(0) }
  }
}
