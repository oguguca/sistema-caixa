/** Protege um valor para CSV: envolve em aspas se tiver separador, aspas ou quebra de linha. */
export function escapar(valor: string, separador = ';'): string {
  if (valor.includes(separador) || valor.includes('"') || valor.includes('\n')) {
    return `"${valor.replace(/"/g, '""')}"`
  }
  return valor
}
