import type { FormaPagamento, Pagamento } from '../db/tipos'

export const FORMAS: { forma: FormaPagamento; rotulo: string }[] = [
  { forma: 'dinheiro', rotulo: 'Dinheiro' },
  { forma: 'pix', rotulo: 'Pix' },
  { forma: 'debito', rotulo: 'Débito' },
  { forma: 'credito', rotulo: 'Crédito' },
]

export const ROTULO_FORMA: Record<FormaPagamento, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  debito: 'Débito',
  credito: 'Crédito',
}

/** Cédulas e moedas dos botões rápidos, em centavos. */
export const CEDULAS = [200, 500, 1000, 2000, 5000, 10000, 20000]

/**
 * O que o operador informou. Para dinheiro, `valor` é o que o cliente ENTREGOU
 * (pode ser maior que a conta e gerar troco). Para as outras formas, é o valor cobrado.
 */
export interface EntradaPagamento {
  forma: FormaPagamento
  valor: number
}

export interface ResultadoPagamento {
  /** Quanto de cada forma foi efetivamente usado para pagar o total. */
  pagamentos: Pagamento[]
  /** Soma do dinheiro entregue pelo cliente. */
  recebidoDinheiro: number
  troco: number
  /** Quanto ainda falta pagar. */
  falta: number
  /** Valor em Pix/cartão acima do total (não gera troco, é erro de digitação). */
  excedente: number
  completo: boolean
}

/**
 * Resolve um pagamento, possivelmente dividido entre várias formas.
 * Pix e cartões são abatidos primeiro; o dinheiro cobre o restante e o que sobrar vira troco.
 */
export function resolverPagamento(total: number, entradas: EntradaPagamento[]): ResultadoPagamento {
  const somar = (forma: FormaPagamento) =>
    entradas.filter((e) => e.forma === forma && e.valor > 0).reduce((s, e) => s + e.valor, 0)

  const naoDinheiro: Pagamento[] = (['pix', 'debito', 'credito'] as const)
    .map((forma) => ({ forma, valor: somar(forma) }))
    .filter((p) => p.valor > 0)
  const totalNaoDinheiro = naoDinheiro.reduce((s, p) => s + p.valor, 0)

  const recebidoDinheiro = somar('dinheiro')
  const excedente = Math.max(0, totalNaoDinheiro - total)
  const restante = Math.max(0, total - totalNaoDinheiro)
  const dinheiroAplicado = Math.min(recebidoDinheiro, restante)
  const falta = restante - dinheiroAplicado

  return {
    pagamentos: [...(dinheiroAplicado > 0 ? [{ forma: 'dinheiro' as const, valor: dinheiroAplicado }] : []), ...naoDinheiro],
    recebidoDinheiro,
    troco: recebidoDinheiro - dinheiroAplicado,
    falta,
    excedente,
    completo: falta === 0 && excedente === 0,
  }
}
