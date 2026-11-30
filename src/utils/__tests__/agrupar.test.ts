import { describe, expect, it } from 'vitest'
import type { Categoria, Produto } from '../../db/tipos'
import { agruparProdutos } from '../agrupar'

const categorias: Categoria[] = [
  { id: 2, nome: 'Refrigerantes', ordem: 2 },
  { id: 1, nome: 'Cervejas', ordem: 1, ordemGrupos: ['lata', 'Long neck', '600ml', 'Litrão'] },
]

let id = 0
const p = (nome: string, categoriaId: number, preco: number, grupo?: string): Produto => ({
  id: ++id,
  nome,
  categoriaId,
  preco,
  custo: 0,
  grupo,
  ativo: true,
  criadoEm: 0,
})

const produtos = [
  p('Original 600', 1, 1400, '600ml'),
  p('Skol lata', 1, 600, 'Lata'),
  p('Brahma litrão', 1, 1200, 'Litrão'),
  p('Brahma lata', 1, 600, 'lata'),
  p('Heineken LN', 1, 1200, 'Long neck'),
  p('Brahma 600', 1, 1300, '600ml'),
  p('Coca 2L', 2, 1400, '2 litros'),
  p('Coca lata', 2, 600, 'Lata'),
  p('Gelo', 1, 1500),
]

const resumo = (secoes: ReturnType<typeof agruparProdutos>) => secoes.map((s) => [s.titulo, s.produtos.map((x) => x.nome)])

describe('agruparProdutos', () => {
  it('na aba da categoria: grupos na ordem da categoria, sem grupo por último', () => {
    const cervejas = produtos.filter((x) => x.categoriaId === 1)
    expect(resumo(agruparProdutos(cervejas, categorias, false))).toEqual([
      ['Lata', ['Brahma lata', 'Skol lata']],
      ['Long neck', ['Heineken LN']],
      ['600ml', ['Brahma 600', 'Original 600']],
      ['Litrão', ['Brahma litrão']],
      ['Outros', ['Gelo']],
    ])
  })

  it('sem ordem definida, grupos vão do mais barato ao mais caro', () => {
    const refri = produtos.filter((x) => x.categoriaId === 2)
    expect(resumo(agruparProdutos(refri, categorias, false)).map(([t]) => t)).toEqual(['Lata', '2 litros'])
  })

  it('em "Todos": categoria na ordem configurada e no título', () => {
    expect(resumo(agruparProdutos(produtos, categorias, true)).map(([t]) => t)).toEqual([
      'Cervejas · Lata',
      'Cervejas · Long neck',
      'Cervejas · 600ml',
      'Cervejas · Litrão',
      'Cervejas · Outros',
      'Refrigerantes · Lata',
      'Refrigerantes · 2 litros',
    ])
  })

  it('categoria sem nenhum grupo vira uma seção só', () => {
    const semGrupos = [p('A', 1, 100), p('B', 1, 200)]
    expect(resumo(agruparProdutos(semGrupos, categorias, false))).toEqual([['', ['A', 'B']]])
    expect(resumo(agruparProdutos(semGrupos, categorias, true))).toEqual([['Cervejas', ['A', 'B']]])
  })
})
