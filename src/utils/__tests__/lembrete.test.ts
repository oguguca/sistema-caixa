import { describe, expect, it } from 'vitest'
import { DIAS_LEMBRETE_BACKUP, diasDesde, precisaLembrarBackup } from '../lembrete'

const DIA = 24 * 60 * 60 * 1000
const agora = 100 * DIA

describe('lembrete de backup', () => {
  it('conta dias inteiros desde uma data', () => {
    expect(diasDesde(agora - 2.5 * DIA, agora)).toBe(2)
  })

  it('lembra quando nunca houve backup e já existem vendas', () => {
    expect(precisaLembrarBackup(null, agora, true)).toBe(true)
  })

  it('não lembra sem vendas novas desde o último backup', () => {
    expect(precisaLembrarBackup(null, agora, false)).toBe(false)
    expect(precisaLembrarBackup(agora - 30 * DIA, agora, false)).toBe(false)
  })

  it(`lembra quando o último backup tem ${DIAS_LEMBRETE_BACKUP} dias ou mais`, () => {
    expect(precisaLembrarBackup(agora - (DIAS_LEMBRETE_BACKUP - 1) * DIA, agora, true)).toBe(false)
    expect(precisaLembrarBackup(agora - DIAS_LEMBRETE_BACKUP * DIA, agora, true)).toBe(true)
  })
})
