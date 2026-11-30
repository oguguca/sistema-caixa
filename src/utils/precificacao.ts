/**
 * Cálculos de custo e preço. Valores em centavos, percentuais como número (40 = 40%).
 *
 * A taxa da maquininha incide sobre o PREÇO de venda, então é tratada como custo variável:
 *   lucro = preço − custo − preço × taxa
 *   margem = lucro / preço      (sobre o preço de venda)
 *   markup = lucro / custo      (sobre o custo)
 */

export interface DadosCompra {
  quantidadeEmbalagens: number
  unidadesPorEmbalagem: number
  valorPago: number
  frete?: number
  gelo?: number
  embalagem?: number
}

export function totalUnidades(d: Pick<DadosCompra, 'quantidadeEmbalagens' | 'unidadesPorEmbalagem'>): number {
  return Math.max(0, d.quantidadeEmbalagens) * Math.max(0, d.unidadesPorEmbalagem)
}

/** Valor pago mais custos extras (frete, gelo, embalagem). */
export function custoTotalCompra(d: DadosCompra): number {
  return d.valorPago + (d.frete ?? 0) + (d.gelo ?? 0) + (d.embalagem ?? 0)
}

/** Custo de cada unidade, arredondado para o centavo. Ex.: fardo de 12 por R$ 48,00 → R$ 4,00. */
export function custoUnitario(d: DadosCompra): number {
  const unidades = totalUnidades(d)
  return unidades > 0 ? Math.round(custoTotalCompra(d) / unidades) : 0
}

/** Valor da taxa da maquininha sobre o preço. */
export function valorTaxa(preco: number, taxa: number): number {
  return Math.round((preco * taxa) / 100)
}

export function lucroUnitario(preco: number, custo: number, taxa = 0): number {
  return preco - custo - valorTaxa(preco, taxa)
}

/** Margem de lucro sobre o preço de venda, em %. NaN se o preço for zero. */
export function margem(preco: number, custo: number, taxa = 0): number {
  if (preco <= 0) return NaN
  return (lucroUnitario(preco, custo, taxa) / preco) * 100
}

/** Markup sobre o custo, em %. Infinity se o custo for zero. */
export function markup(preco: number, custo: number, taxa = 0): number {
  if (custo <= 0) return Infinity
  return (lucroUnitario(preco, custo, taxa) / custo) * 100
}

/**
 * Preço necessário para atingir a margem desejada (sobre o preço), já cobrindo a taxa.
 * preço = custo / (1 − margem − taxa). Retorna null se margem + taxa ≥ 100%.
 */
export function precoParaMargem(custo: number, margemDesejada: number, taxa = 0): number | null {
  const fator = 1 - (margemDesejada + taxa) / 100
  if (fator <= 0) return null
  return Math.round(custo / fator)
}

/** Preço para atingir um markup desejado sobre o custo, já cobrindo a taxa. */
export function precoParaMarkup(custo: number, markupDesejado: number, taxa = 0): number | null {
  const fator = 1 - taxa / 100
  if (fator <= 0) return null
  return Math.round((custo * (1 + markupDesejado / 100)) / fator)
}

const arredondarPara = (valor: number, passo: number) => Math.ceil(valor / passo) * passo

/**
 * Sugestões de preço "comercial" logo acima do preço calculado:
 * terminado em ,50 / ,90 / inteiro. Ex.: R$ 7,42 → R$ 7,50, R$ 7,90, R$ 8,00.
 */
export function precosArredondados(preco: number): number[] {
  if (preco <= 0) return []
  const final90 = arredondarPara(preco + 10, 100) - 10 // menor valor ≥ preço terminado em 90 centavos
  const sugestoes = new Set([arredondarPara(preco, 50), final90 >= preco ? final90 : final90 + 100, arredondarPara(preco, 100)])
  return [...sugestoes].sort((a, b) => a - b)
}

export type NivelMargem = 'baixa' | 'media' | 'boa'

/** Classifica a margem conforme os limites configurados (vermelho/amarelo/verde). */
export function classificarMargem(valor: number, limiteBaixo: number, limiteMedio: number): NivelMargem {
  if (!Number.isFinite(valor) || valor < limiteBaixo) return 'baixa'
  if (valor < limiteMedio) return 'media'
  return 'boa'
}
