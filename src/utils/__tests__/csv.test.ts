import { describe, expect, it } from 'vitest'
import { escapar } from '../csv'

describe('escapar', () => {
  it('deixa valores simples como estão', () => {
    expect(escapar('Cerveja')).toBe('Cerveja')
  })

  it('envolve em aspas e duplica aspas internas quando preciso', () => {
    expect(escapar('a;b')).toBe('"a;b"')
    expect(escapar('Porção "grande"')).toBe('"Porção ""grande"""')
    expect(escapar('linha\n2')).toBe('"linha\n2"')
  })
})
