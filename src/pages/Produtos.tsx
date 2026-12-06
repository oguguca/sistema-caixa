import { useMemo, useState, type ReactNode } from 'react'
import { ArrowDownUp, Plus, Search, Sparkles, Tags } from 'lucide-react'
import { useAvisar } from '../components/Avisos'
import { Botao } from '../components/Botao'
import { Cabecalho } from '../components/Cabecalho'
import { classeCampo } from '../components/Campo'
import { FormProduto } from '../components/produtos/FormProduto'
import { GerenciarCategorias } from '../components/produtos/GerenciarCategorias'
import { ImportarExportar } from '../components/produtos/ImportarExportar'
import { useCategorias, useProdutos } from '../db/produtos'
import { carregarExemplos } from '../db/seed'
import type { Produto } from '../db/tipos'
import { corDoProduto } from '../utils/cores'
import { formatarMoeda } from '../utils/dinheiro'
import { combinaBusca } from '../utils/texto'

export default function Produtos() {
  const categorias = useCategorias()
  const produtos = useProdutos()
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<number | null>(null)
  const [editando, setEditando] = useState<Produto | 'novo' | null>(null)
  const [modal, setModal] = useState<'categorias' | 'arquivo' | null>(null)

  const avisar = useAvisar()

  const carregar = async () => {
    const { criados } = await carregarExemplos()
    avisar(`${criados} produtos de exemplo carregados`)
  }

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

  return (
    <div className="pb-6">
      <Cabecalho titulo="Produtos">
        <Botao onClick={() => setModal('categorias')}>
          <Tags size={20} /> Categorias
        </Botao>
        <Botao onClick={() => setModal('arquivo')}>
          <ArrowDownUp size={20} /> Importar/exportar
        </Botao>
        <Botao variante="primario" onClick={() => setEditando('novo')}>
          <Plus size={20} /> Novo produto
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

        <div className="flex gap-2 overflow-x-auto pb-1">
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
            <p>Cadastre o primeiro em "Novo produto" ou importe uma planilha.</p>
            <Botao className="mt-4" onClick={carregar}>
              <Sparkles size={20} /> Carregar produtos de exemplo
            </Botao>
          </div>
        ) : visiveis.length === 0 ? (
          <p className="p-6 text-center text-suave">Nenhum produto encontrado.</p>
        ) : (
          <ul className="grid gap-2">
            {visiveis.map((p) => {
              const categoria = mapaCategorias.get(p.categoriaId)
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setEditando(p)}
                    className={`flex w-full items-center gap-3 rounded-2xl bg-superficie p-3 text-left transition-colors hover:bg-preenchimento ${
                      p.ativo ? '' : 'opacity-50'
                    }`}
                  >
                    {p.foto ? (
                      <img src={p.foto} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                    ) : (
                      <span
                        className="h-10 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: corDoProduto(p.cor, categoria?.cor) }}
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
      {modal === 'arquivo' && <ImportarExportar aoFechar={() => setModal(null)} />}
    </div>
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
