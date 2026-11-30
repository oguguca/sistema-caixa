import type { LinhaProduto } from '../db/tipos'
import { formatarValor, lerMoeda } from './dinheiro'
import { normalizar } from './texto'

const CABECALHO = ['nome', 'categoria', 'grupo', 'preco', 'custo', 'codigo', 'ativo'] as const

export function escapar(valor: string, separador = ';'): string {
  if (valor.includes(separador) || valor.includes('"') || valor.includes('\n')) {
    return `"${valor.replace(/"/g, '""')}"`
  }
  return valor
}

/**
 * Gera CSV de produtos separado por ";" (abre direto no Excel em português).
 * Valores em reais com vírgula: "12,50".
 */
export function produtosParaCsv(linhas: LinhaProduto[]): string {
  const sep = ';'
  const corpo = linhas.map((l) =>
    [
      l.nome,
      l.categoria,
      l.grupo ?? '',
      formatarValor(l.preco),
      formatarValor(l.custo),
      l.codigo ?? '',
      l.ativo ? 'sim' : 'não',
    ]
      .map((v) => escapar(v, sep))
      .join(sep),
  )
  // BOM no início para o Excel reconhecer UTF-8 (acentos).
  return '﻿' + [CABECALHO.join(sep), ...corpo].join('\r\n') + '\r\n'
}

/** Divide um texto CSV em linhas e colunas, respeitando aspas. */
export function lerCsv(texto: string, separador: string): string[][] {
  const linhas: string[][] = []
  let linha: string[] = []
  let campo = ''
  let entreAspas = false

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (entreAspas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"'
        i++
      } else if (c === '"') {
        entreAspas = false
      } else {
        campo += c
      }
    } else if (c === '"') {
      entreAspas = true
    } else if (c === separador) {
      linha.push(campo)
      campo = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      linha.push(campo)
      linhas.push(linha)
      linha = []
      campo = ''
    } else {
      campo += c
    }
  }
  if (campo !== '' || linha.length > 0) {
    linha.push(campo)
    linhas.push(linha)
  }
  return linhas.filter((l) => l.some((v) => v.trim() !== ''))
}

const VALORES_INATIVO = ['nao', 'n', '0', 'false', 'inativo']

export interface ResultadoLeitura {
  linhas: LinhaProduto[]
  erros: string[]
}

/** Converte CSV (com cabeçalho) em produtos. Aceita ";" ou "," como separador. */
export function csvParaProdutos(texto: string): ResultadoLeitura {
  const limpo = texto.replace(/^﻿/, '')
  const primeiraLinha = limpo.split(/\r?\n/, 1)[0] ?? ''
  const separador = primeiraLinha.includes(';') ? ';' : ','
  const tabela = lerCsv(limpo, separador)
  const erros: string[] = []
  const linhas: LinhaProduto[] = []

  if (tabela.length === 0) return { linhas, erros: ['Arquivo vazio.'] }

  const cabecalho = tabela[0].map((c) => normalizar(c))
  const indice = (nome: string) => cabecalho.indexOf(nome)
  const iNome = indice('nome')
  const iPreco = indice('preco')
  if (iNome < 0 || iPreco < 0) {
    return { linhas, erros: ['O cabeçalho precisa ter pelo menos as colunas "nome" e "preco".'] }
  }
  const iCategoria = indice('categoria')
  const iGrupo = indice('grupo')
  const iCusto = indice('custo')
  const iCodigo = indice('codigo')
  const iAtivo = indice('ativo')

  tabela.slice(1).forEach((colunas, i) => {
    const numeroLinha = i + 2
    const valor = (indiceColuna: number) => (indiceColuna >= 0 ? (colunas[indiceColuna] ?? '').trim() : '')

    const nome = valor(iNome)
    if (!nome) {
      erros.push(`Linha ${numeroLinha}: nome vazio.`)
      return
    }
    const preco = lerMoeda(valor(iPreco))
    if (preco === null || preco < 0) {
      erros.push(`Linha ${numeroLinha}: preço inválido ("${valor(iPreco)}").`)
      return
    }
    const textoCusto = valor(iCusto)
    const custo = textoCusto ? lerMoeda(textoCusto) : 0
    if (custo === null || custo < 0) {
      erros.push(`Linha ${numeroLinha}: custo inválido ("${textoCusto}").`)
      return
    }
    const codigo = valor(iCodigo)
    linhas.push({
      nome,
      categoria: valor(iCategoria) || 'Sem categoria',
      grupo: iGrupo >= 0 ? valor(iGrupo) : undefined,
      preco,
      custo,
      codigo: codigo || undefined,
      ativo: !VALORES_INATIVO.includes(normalizar(valor(iAtivo))),
    })
  })

  return { linhas, erros }
}
