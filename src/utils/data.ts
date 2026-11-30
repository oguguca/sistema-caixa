const dataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const soData = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const soHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** "29/11/2026 21:30" */
export function formatarDataHora(ms: number): string {
  return dataHora.format(ms).replace(',', '')
}

/** "29/11/2026" */
export function formatarData(ms: number): string {
  return soData.format(ms)
}

/** "21:30" */
export function formatarHora(ms: number): string {
  return soHora.format(ms)
}

/** Início do dia (00:00) da data informada, em ms. */
export function inicioDoDia(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Valor para <input type="date"> ("2026-11-29"). */
export function paraInputData(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Lê o valor de <input type="date"> como meia-noite no fuso local. */
export function deInputData(valor: string): number {
  const [ano, mes, dia] = valor.split('-').map(Number)
  return new Date(ano, mes - 1, dia).getTime()
}
