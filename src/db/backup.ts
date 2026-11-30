import { db } from './banco'

const TABELAS = ['categorias', 'produtos', 'comandas', 'vendas', 'caixas', 'movimentos', 'compras', 'config'] as const
type NomeTabela = (typeof TABELAS)[number]

export interface ArquivoBackup {
  app: 'sistema-caixa'
  versao: 1
  criadoEm: number
  tabelas: Record<NomeTabela, unknown[]>
}

/** Copia todos os dados do aparelho para um objeto que pode ser salvo em arquivo. */
export async function gerarBackup(): Promise<ArquivoBackup> {
  const tabelas = {} as ArquivoBackup['tabelas']
  await db.transaction('r', db.tables, async () => {
    for (const nome of TABELAS) tabelas[nome] = await db.table(nome).toArray()
  })
  return { app: 'sistema-caixa', versao: 1, criadoEm: Date.now(), tabelas }
}

/** Confere se o conteúdo é um backup deste sistema. Lança erro com mensagem amigável se não for. */
export function validarBackup(dados: unknown): ArquivoBackup {
  const b = dados as Partial<ArquivoBackup> | null
  if (!b || b.app !== 'sistema-caixa' || !b.tabelas) throw new Error('Este arquivo não é um backup do Sistema de Caixa.')
  if (b.versao !== 1) throw new Error('Versão de backup não suportada.')
  for (const nome of TABELAS) {
    if (!Array.isArray(b.tabelas[nome])) throw new Error(`Backup incompleto: falta "${nome}".`)
  }
  return b as ArquivoBackup
}

/** Substitui TODOS os dados atuais pelos do backup. Tudo ou nada: se falhar, nada muda. */
export async function restaurarBackup(backup: ArquivoBackup): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const nome of TABELAS) {
      const tabela = db.table(nome)
      await tabela.clear()
      await tabela.bulkAdd(backup.tabelas[nome])
    }
  })
}

/** Quantidades para mostrar antes de restaurar. */
export function resumirBackup(backup: ArquivoBackup) {
  return {
    produtos: backup.tabelas.produtos.length,
    vendas: backup.tabelas.vendas.length,
    caixas: backup.tabelas.caixas.length,
    compras: backup.tabelas.compras.length,
  }
}
