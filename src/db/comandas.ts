import { useLiveQuery } from 'dexie-react-hooks'
import * as calc from '../utils/comanda'
import { db } from './banco'
import type { Ajuste, Comanda, ItemComanda, Produto } from './tipos'

/** Comandas abertas, da mais antiga para a mais nova. `undefined` enquanto carrega. */
export function useComandas(): Comanda[] | undefined {
  return useLiveQuery(() => db.comandas.orderBy('abertaEm').toArray(), [])
}

function proximoNome(abertas: Comanda[]): string {
  const usados = new Set(abertas.map((c) => c.identificacao))
  let n = 1
  while (usados.has(`Comanda ${n}`)) n++
  return `Comanda ${n}`
}

export async function criarComanda(identificacao?: string): Promise<number> {
  return db.transaction('rw', db.comandas, async () => {
    const nome = identificacao?.trim() || proximoNome(await db.comandas.toArray())
    return (await db.comandas.add({ identificacao: nome, itens: [], abertaEm: Date.now() })) as number
  })
}

async function alterar(id: number, mudanca: (comanda: Comanda) => Partial<Comanda>) {
  await db.transaction('rw', db.comandas, async () => {
    const comanda = await db.comandas.get(id)
    if (comanda) await db.comandas.put({ ...comanda, ...mudanca(comanda) })
  })
}

const alterarItens = (id: number, fn: (itens: ItemComanda[]) => ItemComanda[]) =>
  alterar(id, (c) => ({ itens: fn(c.itens) }))

export const lancarProduto = (id: number, produto: Produto) => alterarItens(id, (i) => calc.adicionarItem(i, produto))

export const alterarQuantidade = (id: number, uid: string, delta: number) =>
  alterarItens(id, (i) => calc.alterarQuantidade(i, uid, delta))

export const definirQuantidade = (id: number, uid: string, quantidade: number) =>
  alterarItens(id, (i) => calc.definirQuantidade(i, uid, quantidade))

export const removerItem = (id: number, uid: string) => alterarItens(id, (i) => calc.removerItem(i, uid))

export const definirObservacao = (id: number, uid: string, texto: string) =>
  alterarItens(id, (i) => calc.definirObservacao(i, uid, texto))

export const renomearComanda = (id: number, identificacao: string) =>
  alterar(id, (c) => ({ identificacao: identificacao.trim() || c.identificacao }))

export const definirAjustes = (id: number, ajustes: { desconto?: Ajuste; acrescimo?: Ajuste }) =>
  alterar(id, () => ajustes)

export async function excluirComanda(id: number) {
  await db.comandas.delete(id)
}
