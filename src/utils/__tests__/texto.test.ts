import { describe, expect, it } from 'vitest'
import { combinaBusca, normalizar } from '../texto'

describe('texto', () => {
  it('normalizar remove acentos e espaços extras', () => {
    expect(normalizar('  Porção   de FRITAS ')).toBe('porcao de fritas')
  })

  it('combinaBusca encontra palavras em qualquer ordem', () => {
    expect(combinaBusca('Cerveja Heineken Long Neck', 'long heine')).toBe(true)
    expect(combinaBusca('Água com gás', 'agua gas')).toBe(true)
    expect(combinaBusca('Água com gás', 'refri')).toBe(false)
  })
})
