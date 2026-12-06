import { useMemo, useState, type ReactNode } from 'react'
import { Check, CheckSquare, Plus, Search, Tags, Trash2, X } from 'lucide-react'
import { useAvisar } from '../components/Avisos'
import { Botao } from '../components/Botao'
import { Cabecalho } from '../components/Cabecalho'
import { classeCampo } from '../components/Campo'
import { useConfirmar } from '../components/Confirmacao'
import { FormProduto } from '../components/produtos/FormProduto'
import { GerenciarCategorias } from '../components/produtos/GerenciarCategorias'
import { excluirProdutos, useCategorias, useProdutos } from '../db/produtos'
import type { Produto } from '../db/tipos'
import { corDoProduto } from '../utils/cores'
import { formatarMoeda } from '../utils/dinheiro'
import { combinaBusca } from '../utils/texto'
import { useAtalho } from '../hooks/useAtalho'

export default function Produtos() {
  const categorias = useCategorias()
  const produtos = useProdutos()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<number | null>(null)
  const [editando, setEditando] = useState<Produto | 'novo' | null>(null)
  const [modal, setModal] = useState<'categorias' | null>(null)

  const avisar = useAvisar()
  const confirmar = useConfirmar()
  // Modo seleção: tocar marca o produto em vez de abrir a edição.
  const [selecionando, setSelecionando] = useState(false)
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set())

  const mapaCategorias = useMemo(() => new Map(categorias.map((c) => [c.id!, c])), [categorias])

  const visiveis = useMemo(() => {
    return produtos
      .filter((p) => filtro === null || p.categoriaId === filtro)
      .filter((p) => !busca || combinaBusca(`${p.nome} ${p.codigo ?? ''} ${p.grupo ?? ''}`, busca))
      .sort(
        (a, b) =>
          (mapaCategorias.get(a.categoriaId)?.ordem ?? 0) - (mapaCategorias.get(b.categoriaId)?.ordem ?? 0) ||
          a.nome.localeCompare(b.nome),
      )
  }, [produtos, filtro, busca, mapaCategorias])

  const sairDaSelecao = () => {
    setSelecionando(false)
    setSelecionados(new Set())
  }
  useAtalho('Escape', sairDaSelecao, { ativo: selecionando })

  const alternar = (id: number) =>
    setSelecionados((atual) => {
      const novo = new Set(atual)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })

  // "Todos" vale para a lista visível: com filtro ou busca, marca só o que aparece.
  const todosVisiveisMarcados = visiveis.length > 0 && visiveis.every((p) => selecionados.has(p.id!))
  const marcarTodos = () =>
    setSelecionados((atual) => {
      const novo = new Set(atual)
      for (const p of visiveis) {
        if (todosVisiveisMarcados) novo.delete(p.id!)
        else novo.add(p.id!)
      }
      return novo
    })

  const excluirSelecionados = async () => {
    const lista = produtos.filter((p) => selecionados.has(p.id!))
    if (lista.length === 0) return
    const tudo = lista.length === produtos.length
    const ok = await confirmar({
      titulo: tudo ? `Excluir todos os ${lista.length} produtos?` : `Excluir ${lista.length} produto(s)?`,
      mensagem: (
        <>
          <p>
            {lista
              .slice(0, 5)
              .map((p) => p.nome)
              .join(', ')}
            {lista.length > 5 && ` e mais ${lista.length - 5}`} serão removidos do cadastro.
          </p>
          <p className="mt-2 font-semibold text-perigo">
            Isso não pode ser desfeito. Vendas já feitas não são afetadas.
          </p>
          <p className="mt-2 text-base text-suave">
            Dica: para só tirar do caixa, edite o produto e desmarque "Ativo".
          </p>
        </>
      ),
      confirmar: tudo ? 'Excluir todos' : `Excluir ${lista.length}`,
      perigo: true,
    })
    if (!ok) return
    const total = await excluirProdutos(lista.map((p) => p.id!))
    avisar(`${total} produto(s) excluído(s)`)
    sairDaSelecao()
  }

  return (
    <div className={selecionando ? 'pb-28' : 'pb-6'}>
      <Cabecalho titulo="Produtos">
        {produtos.length > 0 && (
          <Botao
            onClick={() => (selecionando ? sairDaSelecao() : setSelecionando(true))}
            aria-pressed={selecionando}
            aria-label={selecionando ? 'Concluir seleção' : 'Selecionar produtos'}
            className="max-sm:px-3"
          >
            {selecionando ? <X size={20} /> : <CheckSquare size={20} />}
            <span className="max-sm:sr-only">{selecionando ? 'Concluir' : 'Selecionar'}</span>
          </Botao>
        )}
        <Botao onClick={() => setModal('categorias')} aria-label="Categorias" className="max-sm:px-3">
          <Tags size={20} />
          <span className="max-sm:sr-only">Categorias</span>
        </Botao>
        <Botao variante="primario" onClick={() => setEditando('novo')} className="max-sm:px-3.5">
          <Plus size={20} />
          <span className="max-sm:hidden">Novo produto</span>
          <span className="sm:hidden">Novo</span>
        </Botao>
      </Cabecalho>

      <div className="grid gap-3 px-4 md:px-6">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-suave" size={20} />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou código"
            className={`${classeCampo} pl-10`}
          />
        </div>

        <div className="rolagem-x -mx-4 flex gap-2 px-4 md:-mx-6 md:px-6">
          <Chip ativo={filtro === null} onClick={() => setFiltro(null)}>
            Todas ({produtos.length})
          </Chip>
          {categorias.map((c) => (
            <Chip key={c.id} ativo={filtro === c.id} onClick={() => setFiltro(c.id!)}>
              {c.nome}
            </Chip>
          ))}
        </div>

        {produtos.length === 0 ? (
          <div className="rounded-2xl bg-superficie p-8 text-center text-suave">
            <p className="text-lg">Nenhum produto cadastrado ainda.</p>
            <p>Cadastre os produtos que você vende, com nome, categoria e preço.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Botao variante="primario" onClick={() => setEditando('novo')}>
                <Plus size={20} /> Novo produto
              </Botao>
            </div>
          </div>
        ) : visiveis.length === 0 ? (
          <p className="p-6 text-center text-suave">Nenhum produto encontrado.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 2xl:grid-cols-2">
            {visiveis.map((p) => {
              const categoria = mapaCategorias.get(p.categoriaId)
              const marcado = selecionados.has(p.id!)
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => (selecionando ? alternar(p.id!) : setEditando(p))}
                    role={selecionando ? 'checkbox' : undefined}
                    aria-checked={selecionando ? marcado : undefined}
                    className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors ${
                      marcado ? 'bg-destaque/15 ring-2 ring-tinta ring-inset' : 'bg-superficie hover:bg-preenchimento'
                    } ${p.ativo ? '' : 'opacity-50'}`}
                  >
                    {selecionando && <Marcador marcado={marcado} />}
                    {p.foto ? (
                      <img src={p.foto} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span
                        className="h-10 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: corDoProduto(p.cor, categoria?.cor),
                        }}
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-semibold">{p.nome}</span>
                      <span className="block truncate text-sm text-suave">
                        {categoria?.nome ?? 'Sem categoria'}
                        {p.grupo && ` › ${p.grupo}`}
                        {p.codigo && ` · cód. ${p.codigo}`}
                        {!p.ativo && ' · inativo'}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="num block text-lg font-bold">{formatarMoeda(p.preco)}</span>
                      <span className="num block text-sm text-suave">custo {formatarMoeda(p.custo)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {selecionando && (
        <div className="vidro fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 flex flex-wrap items-center gap-2 rounded-[26px] p-2 md:right-6 md:bottom-4 md:left-[8.5rem]">
          <Botao onClick={marcarTodos} disabled={visiveis.length === 0}>
            <Check size={20} />
            {todosVisiveisMarcados
              ? 'Desmarcar todos'
              : filtro === null && !busca
                ? `Selecionar todos (${visiveis.length})`
                : `Selecionar os ${visiveis.length} da lista`}
          </Botao>
          <span className="num flex-1 px-2 text-center font-semibold text-suave">
            {selecionados.size === 0 ? 'Toque nos produtos' : `${selecionados.size} selecionado(s)`}
          </span>
          <Botao variante="perigo" onClick={excluirSelecionados} disabled={selecionados.size === 0}>
            <Trash2 size={20} /> Excluir
            {selecionados.size > 0 && ` (${selecionados.size})`}
          </Botao>
        </div>
      )}

      {editando && (
        <FormProduto
          produto={editando === 'novo' ? null : editando}
          categorias={categorias}
          categoriaInicial={filtro ?? undefined}
          aoFechar={() => setEditando(null)}
        />
      )}
      {modal === 'categorias' && (
        <GerenciarCategorias categorias={categorias} produtos={produtos} aoFechar={() => setModal(null)} />
      )}
    </div>
  )
}

/** Círculo de seleção no estilo dos apps da Apple. */
function Marcador({ marcado }: { marcado: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
        marcado ? 'border-transparent bg-destaque text-destaque-texto' : 'border-borda'
      }`}
    >
      {marcado && <Check size={18} strokeWidth={3} />}
    </span>
  )
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 shrink-0 rounded-full px-4 font-semibold whitespace-nowrap transition-colors ${
        ativo ? 'bg-texto text-fundo' : 'bg-superficie text-texto hover:bg-preenchimento'
      }`}
    >
      {children}
    </button>
  )
}
