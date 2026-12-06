import Dexie, { type EntityTable, type Table } from 'dexie'
import type { Caixa, Categoria, Comanda, Compra, Configuracoes, Movimento, Produto, Venda } from './tipos'

export interface RegistroConfig {
  chave: 'geral'
  valor: Configuracoes
}

/** Tabelas com dados do comércio. Todas são sincronizadas com a nuvem. */
export const TABELAS = ['categorias', 'produtos', 'comandas', 'vendas', 'caixas', 'movimentos', 'compras', 'config'] as const
export type NomeTabela = (typeof TABELAS)[number]

export class BancoCaixa extends Dexie {
  categorias!: EntityTable<Categoria, 'id'>
  produtos!: EntityTable<Produto, 'id'>
  comandas!: EntityTable<Comanda, 'id'>
  vendas!: EntityTable<Venda, 'id'>
  caixas!: EntityTable<Caixa, 'id'>
  movimentos!: EntityTable<Movimento, 'id'>
  compras!: EntityTable<Compra, 'id'>
  config!: EntityTable<RegistroConfig, 'chave'>

  constructor(nome = 'sistema-caixa') {
    super(nome)
    this.version(1).stores({
      categorias: '++id, nome, ordem',
      produtos: '++id, nome, categoriaId, codigo',
      comandas: '++id, abertaEm',
      vendas: '++id, caixaId, criadaEm',
      caixas: '++id, status, abertoEm',
      movimentos: '++id, caixaId, criadoEm',
      compras: '++id, produtoId, data',
      config: 'chave',
    })
    // sincPendente = 1 marca o registro alterado no aparelho que ainda não foi para a nuvem.
    this.version(2).stores({
      categorias: '++id, nome, ordem, sincPendente',
      produtos: '++id, nome, categoriaId, codigo, sincPendente',
      comandas: '++id, abertaEm, sincPendente',
      vendas: '++id, caixaId, criadaEm, sincPendente',
      caixas: '++id, status, abertoEm, sincPendente',
      movimentos: '++id, caixaId, criadoEm, sincPendente',
      compras: '++id, produtoId, data, sincPendente',
      config: 'chave, sincPendente',
    })
  }
}

/** Nome do banco local de cada conta: dois donos no mesmo aparelho não misturam dados. */
export const nomeBancoDoUsuario = (usuarioId: string) => `sistema-caixa-${usuarioId}`

/**
 * Banco em uso. Começa no banco antigo (sem conta) e passa para o banco da conta no login,
 * antes de o app aparecer na tela.
 */
export let db = new BancoCaixa()

export function usarBanco(banco: BancoCaixa) {
  if (db !== banco) db.close()
  db = banco
}

/**
 * Apaga todos os registros da tabela um a um (em vez de clear()), para a exclusão também chegar à nuvem.
 * Use dentro de uma transação que inclua a tabela.
 */
export async function apagarTudo(tabela: Table) {
  await tabela.bulkDelete(await tabela.toCollection().primaryKeys())
}
