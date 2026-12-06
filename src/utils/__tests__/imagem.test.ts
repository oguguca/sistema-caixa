import { describe, expect, it } from 'vitest'
import { calcularRecorte } from '../imagem'

describe('calcularRecorte', () => {
  it('foto em pé: corta em cima e embaixo', () => {
    expect(calcularRecorte(3000, 4000)).toEqual({ x: 0, y: 500, lado: 3000 })
  })

  it('foto deitada: corta nas laterais', () => {
    expect(calcularRecorte(1920, 1080)).toEqual({ x: 420, y: 0, lado: 1080 })
  })

  it('foto quadrada: usa a imagem inteira', () => {
    expect(calcularRecorte(500, 500)).toEqual({ x: 0, y: 0, lado: 500 })
  })

  it('arredonda para pixels inteiros', () => {
    expect(calcularRecorte(101, 100)).toEqual({ x: 1, y: 0, lado: 100 })
  })
})
