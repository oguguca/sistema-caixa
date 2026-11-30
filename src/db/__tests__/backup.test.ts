import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../banco'
import { gerarBackup, restaurarBackup, resumirBackup, validarBackup } from '../backup'
import { abrirCaixa } from '../caixa'
import { salvarConfig } from '../config'
import { carregarExemplos } from '../seed'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('backup', () => {
  it('gera, valida e restaura todos os dados (passando por JSON)', async () => {
    await carregarExemplos()
    await abrirCaixa(10000)
    await salvarConfig({ margemPadrao: 50 })
    const original = await gerarBackup()
    const texto = JSON.stringify(original)

    // Muda tudo depois do backup
    await db.produtos.clear()
    await db.caixas.clear()
    await salvarConfig({ margemPadrao: 10 })

    const lido = validarBackup(JSON.parse(texto))
    await restaurarBackup(lido)

    expect(await db.produtos.count()).toBe(original.tabelas.produtos.length)
    expect(await db.caixas.count()).toBe(1)
    expect((await db.config.get('geral'))?.valor.margemPadrao).toBe(50)
    expect(resumirBackup(lido).produtos).toBeGreaterThan(0)
  })

  it('preserva os ids (vendas continuam ligadas ao caixa)', async () => {
    const caixaId = await abrirCaixa(0)
    const backup = await gerarBackup()
    await db.caixas.clear()
    await restaurarBackup(backup)
    expect((await db.caixas.get(caixaId))?.fundoInicial).toBe(0)
  })

  it('recusa arquivos que não são backup', () => {
    expect(() => validarBackup({ produtos: [] })).toThrow(/não é um backup/)
    expect(() => validarBackup(null)).toThrow()
    expect(() => validarBackup({ app: 'sistema-caixa', versao: 2, tabelas: {} })).toThrow(/Versão/)
    expect(() => validarBackup({ app: 'sistema-caixa', versao: 1, tabelas: { produtos: [] } })).toThrow(/incompleto/)
  })
})
