import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { apagarTudo, BancoCaixa } from '../../db/banco'
import { ativarRastreamento, filaEmMemoria, type FilaExclusoes } from '../rastreamento'
import {
  contarPendencias,
  sincronizar,
  type LinhaEnvio,
  type LinhaRemota,
  type Marcador,
  type Remoto,
} from '../sincronizar'

/** Nuvem em memória com a mesma regra do servidor: hora sempre crescente a cada gravação. */
function nuvemFalsa() {
  const linhas = new Map<string, LinhaRemota>()
  let relogio = Date.parse('2026-01-01T00:00:00Z')
  const remoto: Remoto & { linhas: Map<string, LinhaRemota> } = {
    linhas,
    async enviar(lote: LinhaEnvio[]) {
      for (const l of lote) {
        relogio += 1
        linhas.set(`${l.tabela}|${l.id}`, { ...structuredClone(l), atualizado_em: new Date(relogio).toISOString() })
      }
    },
    async buscar(desde, limite) {
      return [...linhas.values()]
        .filter((l) => !desde || l.atualizado_em >= desde)
        .sort((a, b) => a.atualizado_em.localeCompare(b.atualizado_em))
        .slice(0, limite)
        .map((l) => structuredClone(l))
    },
    async contar() {
      return [...linhas.values()].filter((l) => !l.excluido).length
    },
  }
  return remoto
}

const marcadorEmMemoria = (): Marcador => {
  let valor: string | null = null
  return { ler: () => valor, gravar: (v) => (valor = v) }
}

let contador = 0
const abertos: BancoCaixa[] = []

function aparelho(nuvem: Remoto) {
  const banco = new BancoCaixa(`teste-sinc-${++contador}`)
  abertos.push(banco)
  const fila: FilaExclusoes = filaEmMemoria()
  const marcador = marcadorEmMemoria()
  ativarRastreamento(banco, fila)
  return { banco, fila, sinc: () => sincronizar(banco, nuvem, fila, marcador) }
}

afterEach(async () => {
  await Promise.all(abertos.splice(0).map((b) => b.delete()))
})

describe('sincronização com a nuvem', () => {
  it('cria ids únicos entre aparelhos e marca o registro como pendente', async () => {
    const nuvem = nuvemFalsa()
    const a = aparelho(nuvem)
    const id = (await a.banco.categorias.add({ nome: 'Cervejas', ordem: 1 })) as number
    expect(id).toBeGreaterThan(1e15)
    expect(await contarPendencias(a.banco, a.fila)).toBe(1)
  })

  it('o que é criado num aparelho chega no outro, sem os campos de controle', async () => {
    const nuvem = nuvemFalsa()
    const a = aparelho(nuvem)
    const b = aparelho(nuvem)
    const categoriaId = (await a.banco.categorias.add({ nome: 'Cervejas', ordem: 1 })) as number
    await a.banco.produtos.add({ nome: 'Lata', categoriaId, preco: 700, custo: 400, ativo: true, criadoEm: 1 })

    expect(await a.sinc()).toEqual({ enviados: 2, recebidos: 2 })
    expect(await contarPendencias(a.banco, a.fila)).toBe(0)
    expect(nuvem.linhas.get(`categorias|${categoriaId}`)?.dados).toEqual({
      id: categoriaId,
      nome: 'Cervejas',
      ordem: 1,
    })

    await b.sinc()
    const produtos = await b.banco.produtos.toArray()
    expect(produtos).toHaveLength(1)
    expect(produtos[0]).toMatchObject({ nome: 'Lata', categoriaId, preco: 700 })
    // O que chegou da nuvem não volta como pendência.
    expect(await contarPendencias(b.banco, b.fila)).toBe(0)
  })

  it('alteração e exclusão também chegam ao outro aparelho', async () => {
    const nuvem = nuvemFalsa()
    const a = aparelho(nuvem)
    const b = aparelho(nuvem)
    const id = (await a.banco.categorias.add({ nome: 'Cervejas', ordem: 1 })) as number
    const outra = (await a.banco.categorias.add({ nome: 'Porções', ordem: 2 })) as number
    await a.sinc()
    await b.sinc()

    await b.banco.categorias.update(id, { nome: 'Cervejas geladas' })
    await b.banco.categorias.delete(outra)
    expect(await contarPendencias(b.banco, b.fila)).toBe(2)
    await b.sinc()
    await a.sinc()

    expect(await a.banco.categorias.toArray()).toEqual([expect.objectContaining({ id, nome: 'Cervejas geladas' })])
    expect(nuvem.linhas.get(`categorias|${outra}`)?.excluido).toBe(true)
  })

  it('apagarTudo leva a exclusão para a nuvem (clear() não levaria)', async () => {
    const nuvem = nuvemFalsa()
    const a = aparelho(nuvem)
    await a.banco.vendas.bulkAdd([
      {
        comandaIdentificacao: 'A',
        itens: [],
        subtotal: 0,
        desconto: 0,
        taxaServico: 0,
        total: 0,
        pagamentos: [],
        troco: 0,
        caixaId: 1,
        criadaEm: 1,
      },
      {
        comandaIdentificacao: 'B',
        itens: [],
        subtotal: 0,
        desconto: 0,
        taxaServico: 0,
        total: 0,
        pagamentos: [],
        troco: 0,
        caixaId: 1,
        criadaEm: 2,
      },
    ] as never)
    await a.sinc()
    await a.banco.transaction('rw', a.banco.vendas, () => apagarTudo(a.banco.vendas))
    await a.sinc()
    expect(await nuvem.contar()).toBe(0)
  })

  it('exclusão de transação que falhou não vai para a fila', async () => {
    const nuvem = nuvemFalsa()
    const a = aparelho(nuvem)
    const id = (await a.banco.categorias.add({ nome: 'X', ordem: 1 })) as number
    await expect(
      a.banco.transaction('rw', a.banco.categorias, async () => {
        await a.banco.categorias.delete(id)
        throw new Error('falhou')
      }),
    ).rejects.toThrow('falhou')
    expect(a.fila.ler()).toEqual([])
    expect(await a.banco.categorias.get(id)).toBeDefined()
  })

  it('alteração local ainda não enviada não é sobrescrita pela nuvem', async () => {
    const nuvem = nuvemFalsa()
    const a = aparelho(nuvem)
    const b = aparelho(nuvem)
    const id = (await a.banco.categorias.add({ nome: 'Original', ordem: 1 })) as number
    await a.sinc()
    await b.sinc()

    await a.banco.categorias.update(id, { nome: 'Do A' })
    await a.sinc()
    await b.banco.categorias.update(id, { nome: 'Do B' })
    await b.sinc() // B sobe a dele por último: vale a mais recente
    await a.sinc()

    expect((await a.banco.categorias.get(id))?.nome).toBe('Do B')
    expect((await b.banco.categorias.get(id))?.nome).toBe('Do B')
  })

  it('config (chave de texto) também sincroniza', async () => {
    const nuvem = nuvemFalsa()
    const a = aparelho(nuvem)
    const b = aparelho(nuvem)
    await a.banco.config.put({ chave: 'geral', valor: { taxaServico: 10 } as never })
    await a.sinc()
    await b.sinc()
    expect((await b.banco.config.get('geral'))?.valor).toEqual({ taxaServico: 10 })
  })
})
