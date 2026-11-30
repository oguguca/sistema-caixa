/**
 * Utilitários de dinheiro. Todos os valores são inteiros em centavos.
 */

const formatador = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

/** Formata centavos como "R$ 1.234,56". */
export function formatarMoeda(centavos: number): string {
  // Intl usa espaço não separável; trocamos por espaço comum para facilitar testes e cópia.
  return formatador.format(centavos / 100).replace(/ /g, ' ')
}

/** Formata centavos sem o símbolo: "1.234,56". */
export function formatarValor(centavos: number): string {
  const texto = formatarMoeda(Math.abs(centavos)).replace(/^R\$\s?/, '')
  return centavos < 0 ? `-${texto}` : texto
}

/**
 * Converte texto digitado em centavos.
 * Aceita "12,50", "12.50", "1.234,56", "R$ 8", "8". Retorna null se não for um número válido.
 */
export function lerMoeda(texto: string): number | null {
  let limpo = texto.replace(/R\$/gi, '').replace(/\s/g, '')
  if (limpo === '') return null

  if (limpo.includes(',')) {
    // Formato brasileiro: pontos são separadores de milhar.
    limpo = limpo.replace(/\./g, '').replace(',', '.')
  } else {
    const partes = limpo.split('.')
    // "1.234" ou "1.234.567" = milhar; "12.5" ou "12.50" = decimal.
    if (partes.length > 2 || (partes.length === 2 && partes[1].length === 3)) {
      limpo = partes.join('')
    }
  }

  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return null
  return Math.round(Number(limpo) * 100)
}

/** Aplica um percentual a um valor em centavos, arredondando para o centavo mais próximo. */
export function percentualDe(centavos: number, percentual: number): number {
  return Math.round((centavos * percentual) / 100)
}

/** Converte um texto de percentual ("10", "12,5") em número. Retorna null se inválido. */
export function lerPercentual(texto: string): number | null {
  const limpo = texto.replace('%', '').replace(/\s/g, '').replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return null
  return Number(limpo)
}

/** Formata um percentual com até 1 casa decimal: "12,5%". */
export function formatarPercentual(valor: number): string {
  if (!Number.isFinite(valor)) return '—'
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}
