import { describe, expect, it } from 'vitest'
import type { LinhaProduto } from '../../db/tipos'
import { csvParaProdutos, lerCsv, produtosParaCsv } from '../csv'

const exemplo: LinhaProduto[] = [
  { nome: 'Cerveja Lata 350ml', categoria: 'Cervejas', preco: 700, custo: 400, codigo: 'L1', ativo: true },
  { nome: 'Porção de "fritas"; grande', categoria: 'Porções', preco: 3500, custo: 1200, ativo: false },
]

describe('CSV de produtos', () => {
  it('exporta e importa sem perder dados', () => {
    const csv = produtosParaCsv(exemplo)
    const { linhas, erros } = csvParaProdutos(csv)
    expect(erros).toEqual([])
    expect(linhas).toEqual([
      { ...exemplo[0], grupo: '' },
      { ...exemplo[1], grupo: '', codigo: undefined },
    ])
  })

  it('aceita separador vírgula e cabeçalho com acento', () => {
    const csv = 'Nome,Categoria,Preço,Custo\nÁgua,Bebidas,"3,50",1.20\n'
    const { linhas, erros } = csvParaProdutos(csv)
    expect(erros).toEqual([])
    expect(linhas[0]).toMatchObject({ nome: 'Água', categoria: 'Bebidas', preco: 350, custo: 120, ativo: true })
  })

  it('usa "Sem categoria" e custo zero quando faltam colunas', () => {
    const { linhas } = csvParaProdutos('nome;preco\nGelo;5\n')
    expect(linhas[0]).toMatchObject({ categoria: 'Sem categoria', preco: 500, custo: 0 })
  })

  it('lê a coluna grupo; sem a coluna, grupo fica indefinido', () => {
    expect(csvParaProdutos('nome;categoria;grupo;preco\nSkol;Cervejas;Lata;6\n').linhas[0].grupo).toBe('Lata')
    expect(csvParaProdutos('nome;preco\nGelo;5\n').linhas[0].grupo).toBeUndefined()
  })

  it('reporta linhas inválidas com o número da linha', () => {
    const { linhas, erros } = csvParaProdutos('nome;preco\nA;abc\n;5\nB;2\n')
    expect(linhas).toHaveLength(1)
    expect(erros).toEqual(['Linha 2: preço inválido ("abc").', 'Linha 3: nome vazio.'])
  })

  it('rejeita cabeçalho sem nome/preco', () => {
    expect(csvParaProdutos('produto;valor\nA;1\n').erros).toHaveLength(1)
  })

  it('lerCsv respeita aspas e quebras de linha dentro do campo', () => {
    expect(lerCsv('a;"b;c"\n"linha\n2";d', ';')).toEqual([
      ['a', 'b;c'],
      ['linha\n2', 'd'],
    ])
  })
})
