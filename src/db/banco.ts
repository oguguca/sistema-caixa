import Dexie, { type EntityTable } from 'dexie'
import type { Caixa, Categoria, Comanda, Compra, Configuracoes, Movimento, Produto, Venda } from './tipos'

export interface RegistroConfig {
  chave: 'geral'
  valor: Configuracoes
}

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
  }
}

export const db = new BancoCaixa()
