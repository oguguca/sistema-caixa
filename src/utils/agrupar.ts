import type { Categoria, Produto } from '../db/tipos'
import { normalizar } from './texto'

export interface SecaoProdutos {
  chave: string
  /** Título da seção; vazio quando não há o que separar. */
  titulo: string
  produtos: Produto[]
}

const porNome = (a: Produto, b: Produto) => a.nome.localeCompare(b.nome)

/**
 * Separa os produtos em seções por categoria e grupo (ex.: "Cervejas · Lata").
 * Os grupos seguem a ordem definida na categoria (`ordemGrupos`); os que não estão nela vêm depois,
 * do mais barato ao mais caro. Produtos sem grupo ficam por último, em "Outros".
 * Com `mostrarCategoria = false` (aba de uma categoria só), o título é só o nome do grupo.
 */
export function agruparProdutos(produtos: Produto[], categorias: Categoria[], mostrarCategoria: boolean): SecaoProdutos[] {
  const ordenadas = [...categorias].sort((a, b) => a.ordem - b.ordem)
  const conhecidas = new Set(ordenadas.map((c) => c.id))
  const lista: { id: number | undefined; nome: string; ordemGrupos?: string[] }[] = [
    ...ordenadas.map((c) => ({ id: c.id, nome: c.nome, ordemGrupos: c.ordemGrupos })),
    { id: undefined, nome: 'Sem categoria' },
  ]

  const secoes: SecaoProdutos[] = []
  for (const categoria of lista) {
    const daCategoria = produtos.filter((p) =>
      categoria.id === undefined ? !conhecidas.has(p.categoriaId) : p.categoriaId === categoria.id,
    )
    if (daCategoria.length === 0) continue

    // Agrupa ignorando maiúsculas/acentos ("lata" e "Lata" são o mesmo grupo).
    const grupos = new Map<string, { nome: string; produtos: Produto[] }>()
    for (const p of daCategoria) {
      const nome = p.grupo?.trim() ?? ''
      const chave = normalizar(nome)
      const grupo = grupos.get(chave) ?? { nome, produtos: [] }
      grupo.produtos.push(p)
      grupos.set(chave, grupo)
    }

    const semGrupo = grupos.get('')
    grupos.delete('')
    const posicao = (nome: string) => {
      const i = (categoria.ordemGrupos ?? []).findIndex((g) => normalizar(g) === normalizar(nome))
      return i < 0 ? Infinity : i
    }
    const menorPreco = (g: { produtos: Produto[] }) => Math.min(...g.produtos.map((p) => p.preco))
    const comGrupo = [...grupos.values()].sort(
      (a, b) => posicao(a.nome) - posicao(b.nome) || menorPreco(a) - menorPreco(b) || a.nome.localeCompare(b.nome),
    )

    const prefixo = mostrarCategoria ? categoria.nome : ''
    const titulo = (grupo: string) => [prefixo, grupo].filter(Boolean).join(' · ')

    for (const g of comGrupo) {
      secoes.push({ chave: `${categoria.id}-${normalizar(g.nome)}`, titulo: titulo(g.nome), produtos: g.produtos.sort(porNome) })
    }
    if (semGrupo) {
      secoes.push({
        chave: `${categoria.id}-`,
        titulo: titulo(comGrupo.length > 0 ? 'Outros' : ''),
        produtos: semGrupo.produtos.sort(porNome),
      })
    }
  }
  return secoes
}
