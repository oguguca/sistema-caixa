import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './banco'
import type { Caixa, Movimento } from './tipos'

/** Caixa aberto no momento: `null` se fechado, `undefined` enquanto carrega. */
export function useCaixaAberto(): Caixa | null | undefined {
  return useLiveQuery(async () => (await db.caixas.where('status').equals('aberto').first()) ?? null, [])
}

export async function buscarCaixaAberto(): Promise<Caixa | undefined> {
  return db.caixas.where('status').equals('aberto').first()
}

/** Abre o caixa com o fundo de troco informado. Recusa se já houver um aberto. */
export async function abrirCaixa(fundoInicial: number): Promise<number> {
  return db.transaction('rw', db.caixas, async () => {
    if (await buscarCaixaAberto()) throw new Error('Já existe um caixa aberto.')
    return (await db.caixas.add({ status: 'aberto', abertoEm: Date.now(), fundoInicial })) as number
  })
}

// ---------- Sangria e suprimento ----------

export function useMovimentos(caixaId?: number): Movimento[] {
  return (
    useLiveQuery(
      () => (caixaId ? db.movimentos.where('caixaId').equals(caixaId).sortBy('criadoEm') : []),
      [caixaId],
    ) ?? []
  )
}

/** Registra sangria (retirada) ou suprimento (entrada de dinheiro) no caixa aberto. */
export async function registrarMovimento(tipo: Movimento['tipo'], valor: number, motivo?: string): Promise<number> {
  if (valor <= 0) throw new Error('Informe um valor maior que zero.')
  return db.transaction('rw', db.caixas, db.movimentos, async () => {
    const caixa = await buscarCaixaAberto()
    if (!caixa) throw new Error('Abra o caixa primeiro.')
    return (await db.movimentos.add({
      caixaId: caixa.id!,
      tipo,
      valor,
      motivo: motivo?.trim() || undefined,
      criadoEm: Date.now(),
    })) as number
  })
}

export async function excluirMovimento(id: number) {
  await db.movimentos.delete(id)
}
