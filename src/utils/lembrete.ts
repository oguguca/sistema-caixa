/** Depois de quantos dias sem backup o sistema passa a lembrar. */
export const DIAS_LEMBRETE_BACKUP = 3

const DIA = 24 * 60 * 60 * 1000

export const diasDesde = (data: number, agora: number) => Math.floor((agora - data) / DIA)

/**
 * Lembra de baixar backup quando há vendas que ainda não estão em nenhum backup
 * e o último backup é antigo (ou nunca foi feito).
 */
export function precisaLembrarBackup(ultimoBackup: number | null, agora: number, temVendasNovas: boolean): boolean {
  if (!temVendasNovas) return false
  return ultimoBackup === null || diasDesde(ultimoBackup, agora) >= DIAS_LEMBRETE_BACKUP
}
