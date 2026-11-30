import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './banco'
import { CONFIG_PADRAO, type Configuracoes } from './tipos'

export async function lerConfig(): Promise<Configuracoes> {
  const registro = await db.config.get('geral')
  return { ...CONFIG_PADRAO, ...registro?.valor }
}

export async function salvarConfig(parcial: Partial<Configuracoes>): Promise<void> {
  const atual = await lerConfig()
  await db.config.put({ chave: 'geral', valor: { ...atual, ...parcial } })
}

/** Configurações atuais, atualizadas automaticamente quando mudam. */
export function useConfig(): Configuracoes {
  return useLiveQuery(lerConfig, [], CONFIG_PADRAO)
}
