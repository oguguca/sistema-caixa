import { useLiveQuery } from 'dexie-react-hooks'
import { normalizar } from '../utils/texto'
import { db } from './banco'
import type { Categoria, LinhaProduto, Produto } from './tipos'

// ---------- Leitura (hooks reativos) ----------

export function useCategorias(): Categoria[] {
  return useLiveQuery(() => db.categorias.orderBy('ordem').toArray(), []) ?? []
}

export function useProdutos(): Produto[] {
  return useLiveQuery(() => db.produtos.toArray(), []) ?? []
}

// ---------- Categorias ----------

export async function criarCategoria(nome: string, cor?: string): Promise<number> {
  const ultima = await db.categorias.orderBy('ordem').last()
  return (await db.categorias.add({ nome: nome.trim(), cor, ordem: (ultima?.ordem ?? 0) + 1 })) as number
}

export async function atualizarCategoria(id: number, dados: Partial<Omit<Categoria, 'id'>>) {
  await db.categorias.update(id, dados)
}

/** Exclui a categoria. Recusa se ainda houver produtos nela. */
export async function excluirCategoria(id: number) {
  const quantidade = await db.produtos.where('categoriaId').equals(id).count()
  if (quantidade > 0) {
    throw new Error(`Esta categoria tem ${quantidade} produto(s). Mova ou exclua os produtos antes.`)
  }
  await db.categorias.delete(id)
}

/** Move a categoria uma posição para cima (-1) ou para baixo (+1) nas abas. */
export async function moverCategoria(id: number, direcao: -1 | 1) {
  await db.transaction('rw', db.categorias, async () => {
    const lista = await db.categorias.orderBy('ordem').toArray()
    const i = lista.findIndex((c) => c.id === id)
    const j = i + direcao
    if (i < 0 || j < 0 || j >= lista.length) return
    ;[lista[i], lista[j]] = [lista[j], lista[i]]
    await db.categorias.bulkPut(lista.map((c, ordem) => ({ ...c, ordem: ordem + 1 })))
  })
}

// ---------- Produtos ----------

export async function salvarProduto(produto: Produto): Promise<number> {
  const codigo = produto.codigo?.trim() || undefined
  if (codigo) {
    const repetido = await db.produtos.where('codigo').equals(codigo).first()
    if (repetido && repetido.id !== produto.id) {
      throw new Error(`O código "${codigo}" já é usado por "${repetido.nome}".`)
    }
  }
  const dados = { ...produto, nome: produto.nome.trim(), codigo, grupo: produto.grupo?.trim() || undefined }
  if (dados.id) {
    await db.produtos.put(dados)
    return dados.id
  }
  return (await db.produtos.add({ ...dados, criadoEm: Date.now() })) as number
}

export async function excluirProduto(id: number) {
  await db.produtos.delete(id)
}

/** Apaga vários produtos de uma vez. Vendas já feitas não mudam (guardam cópia do nome e preço). */
export async function excluirProdutos(ids: number[]): Promise<number> {
  if (ids.length === 0) return 0
  await db.produtos.bulkDelete(ids)
  return ids.length
}

// ---------- Importação / exportação ----------

export async function exportarProdutos(): Promise<LinhaProduto[]> {
  const [categorias, produtos] = await Promise.all([db.categorias.orderBy('ordem').toArray(), db.produtos.toArray()])
  const nomes = new Map(categorias.map((c) => [c.id, c.nome]))
  const ordem = new Map(categorias.map((c) => [c.id, c.ordem]))
  return produtos
    .sort((a, b) => (ordem.get(a.categoriaId) ?? 0) - (ordem.get(b.categoriaId) ?? 0) || a.nome.localeCompare(b.nome))
    .map((p) => ({
      nome: p.nome,
      categoria: nomes.get(p.categoriaId) ?? 'Sem categoria',
      grupo: p.grupo ?? '',
      preco: p.preco,
      custo: p.custo,
      codigo: p.codigo,
      cor: p.cor,
      ativo: p.ativo,
    }))
}

/**
 * Importa produtos. Categorias são encontradas pelo nome (criadas se não existirem).
 * Produto existente é atualizado se tiver o mesmo código ou, sem código, o mesmo nome.
 */
export async function importarProdutos(linhas: LinhaProduto[]): Promise<{ criados: number; atualizados: number }> {
  let criados = 0
  let atualizados = 0

  await db.transaction('rw', db.categorias, db.produtos, async () => {
    const categorias = await db.categorias.orderBy('ordem').toArray()
    const idPorNome = new Map(categorias.map((c) => [normalizar(c.nome), c.id!]))
    let ordem = categorias.at(-1)?.ordem ?? 0

    const produtos = await db.produtos.toArray()
    const porCodigo = new Map(produtos.filter((p) => p.codigo).map((p) => [p.codigo!, p]))
    const porNome = new Map(produtos.map((p) => [normalizar(p.nome), p]))

    for (const linha of linhas) {
      const chaveCategoria = normalizar(linha.categoria)
      let categoriaId = idPorNome.get(chaveCategoria)
      if (categoriaId === undefined) {
        categoriaId = (await db.categorias.add({ nome: linha.categoria.trim(), ordem: ++ordem })) as number
        idPorNome.set(chaveCategoria, categoriaId)
      }

      const codigo = linha.codigo?.trim() || undefined
      const existente = (codigo && porCodigo.get(codigo)) || porNome.get(normalizar(linha.nome))
      const dados = {
        nome: linha.nome.trim(),
        categoriaId,
        grupo: linha.grupo === undefined ? existente?.grupo : linha.grupo.trim() || undefined,
        preco: linha.preco,
        custo: linha.custo,
        codigo,
        cor: linha.cor ?? existente?.cor,
        ativo: linha.ativo,
      }

      if (existente) {
        const atualizado = { ...existente, ...dados }
        await db.produtos.put(atualizado)
        porNome.set(normalizar(atualizado.nome), atualizado)
        if (codigo) porCodigo.set(codigo, atualizado)
        atualizados++
      } else {
        const novo: Produto = { ...dados, criadoEm: Date.now() }
        novo.id = (await db.produtos.add(novo)) as number
        porNome.set(normalizar(novo.nome), novo)
        if (codigo) porCodigo.set(codigo, novo)
        criados++
      }
    }
  })

  return { criados, atualizados }
}

/** Valida o JSON de produtos exportado pelo sistema. */
export function lerJsonProdutos(texto: string): LinhaProduto[] {
  const dados = JSON.parse(texto)
  const lista = Array.isArray(dados) ? dados : dados?.produtos
  if (!Array.isArray(lista)) throw new Error('Arquivo JSON sem a lista "produtos".')
  return lista.map((p: Partial<LinhaProduto>, i: number) => {
    if (typeof p?.nome !== 'string' || !p.nome.trim()) throw new Error(`Produto ${i + 1}: nome inválido.`)
    if (!Number.isInteger(p.preco) || p.preco! < 0) throw new Error(`Produto ${i + 1}: preço inválido.`)
    return {
      nome: p.nome,
      categoria: typeof p.categoria === 'string' && p.categoria.trim() ? p.categoria : 'Sem categoria',
      grupo: typeof p.grupo === 'string' ? p.grupo : undefined,
      preco: p.preco!,
      custo: Number.isInteger(p.custo) && p.custo! >= 0 ? p.custo! : 0,
      codigo: typeof p.codigo === 'string' ? p.codigo : undefined,
      cor: typeof p.cor === 'string' ? p.cor : undefined,
      ativo: p.ativo !== false,
    }
  })
}
