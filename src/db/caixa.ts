import { useLiveQuery } from 'dexie-react-hooks'
import { calcularFechamento } from '../utils/fechamento'
import { db } from './banco'
import type { Caixa, Movimento, Venda } from './tipos'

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

// ---------- Fechamento ----------

export interface DadosCaixa {
  caixa: Caixa
  vendas: Venda[]
  movimentos: Movimento[]
}

export async function lerDadosCaixa(caixaId: number): Promise<DadosCaixa | null> {
  const caixa = await db.caixas.get(caixaId)
  if (!caixa) return null
  const [vendas, movimentos] = await Promise.all([
    db.vendas.where('caixaId').equals(caixaId).sortBy('criadaEm'),
    db.movimentos.where('caixaId').equals(caixaId).sortBy('criadoEm'),
  ])
  return { caixa, vendas, movimentos }
}

/** Caixa com suas vendas e movimentos, atualizado em tempo real. `undefined` enquanto carrega. */
export function useDadosCaixa(caixaId?: number): DadosCaixa | null | undefined {
  return useLiveQuery(() => (caixaId ? lerDadosCaixa(caixaId) : null), [caixaId])
}

/** Caixas já fechados, do mais recente para o mais antigo. */
export function useCaixasFechados(): Caixa[] {
  return useLiveQuery(() => db.caixas.where('status').equals('fechado').reverse().sortBy('abertoEm'), []) ?? []
}

/** Fecha o caixa gravando o valor contado, o esperado e o total vendido. */
export async function fecharCaixa(caixaId: number, valorContado: number): Promise<void> {
  await db.transaction('rw', db.caixas, db.vendas, db.movimentos, async () => {
    const dados = await lerDadosCaixa(caixaId)
    if (!dados || dados.caixa.status !== 'aberto') throw new Error('Este caixa não está aberto.')
    const resumo = calcularFechamento(dados.caixa, dados.vendas, dados.movimentos)
    await db.caixas.update(caixaId, {
      status: 'fechado',
      fechadoEm: Date.now(),
      valorContado,
      valorEsperado: resumo.dinheiroEsperado,
      totalVendido: resumo.totalVendido,
    })
  })
}

export interface ContagemMovimentacao {
  vendas: number
  caixas: number
  movimentos: number
  comandas: number
}

/** Quanto existe de histórico de vendas e caixas (para mostrar antes de limpar). */
export async function contarMovimentacao(): Promise<ContagemMovimentacao> {
  const [vendas, caixas, movimentos, comandas] = await Promise.all([
    db.vendas.count(),
    db.caixas.count(),
    db.movimentos.count(),
    db.comandas.count(),
  ])
  return { vendas, caixas, movimentos, comandas }
}

/**
 * Zera o histórico do caixa: vendas, caixas (inclusive o aberto), sangrias/suprimentos e comandas abertas.
 * Produtos, categorias, compras e ajustes continuam. Não pode ser desfeito.
 */
export async function limparMovimentacao(): Promise<void> {
  await db.transaction('rw', db.vendas, db.caixas, db.movimentos, db.comandas, async () => {
    await Promise.all([db.vendas.clear(), db.caixas.clear(), db.movimentos.clear(), db.comandas.clear()])
  })
}
