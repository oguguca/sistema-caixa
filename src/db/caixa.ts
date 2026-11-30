import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './banco'
import type { Caixa } from './tipos'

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
