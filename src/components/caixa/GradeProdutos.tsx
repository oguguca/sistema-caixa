import { useMemo, useState, type RefObject } from 'react'
import { Search, X } from 'lucide-react'
import { BotaoAjuda } from '../Tutorial'
import type { Categoria, Produto } from '../../db/tipos'
import { corDoProduto } from '../../utils/cores'
import { formatarMoeda } from '../../utils/dinheiro'
import { agruparProdutos } from '../../utils/agrupar'
import { combinaBusca, normalizar } from '../../utils/texto'
import { classeCampo } from '../Campo'

interface Props {
  produtos: Produto[]
  categorias: Categoria[]
  /** Quantidade de cada produto na comanda ativa (para o selo no botão). */
  quantidades: Map<number, number>
  aoTocar: (produto: Produto) => void
  refBusca?: RefObject<HTMLInputElement | null>
  /** Ids dos produtos mais vendidos, em ordem. Vazio esconde a aba. */
  maisVendidos?: number[]
}

const TODOS = -1
const MAIS_VENDIDOS = -2
const CHAVE_ABA = 'abaCaixa'

export function GradeProdutos({ produtos, categorias, quantidades, aoTocar, refBusca, maisVendidos = [] }: Props) {
  const [busca, setBusca] = useState('')
  // A aba escolhida fica salva: quem prefere "Mais vendidos" não precisa trocar toda vez.
  const [aba, setAbaEstado] = useState<number>(() => Number(localStorage.getItem(CHAVE_ABA)) || TODOS)
  const setAba = (nova: number) => {
    setAbaEstado(nova)
    localStorage.setItem(CHAVE_ABA, String(nova))
  }

  const ativos = useMemo(() => produtos.filter((p) => p.ativo), [produtos])
  const mapaCategorias = useMemo(() => new Map(categorias.map((c) => [c.id!, c])), [categorias])
  const abas = useMemo(() => categorias.filter((c) => ativos.some((p) => p.categoriaId === c.id)), [categorias, ativos])

  // Aba salva que não existe mais (categoria apagada, sem vendas) volta para "Todos".
  const abaValida =
    aba === TODOS || (aba === MAIS_VENDIDOS ? maisVendidos.length > 0 : abas.some((c) => c.id === aba)) ? aba : TODOS

  const visiveis = useMemo(() => {
    if (!busca && abaValida === MAIS_VENDIDOS) {
      const posicao = new Map(maisVendidos.map((id, i) => [id, i]))
      return ativos.filter((p) => posicao.has(p.id!)).sort((a, b) => posicao.get(a.id!)! - posicao.get(b.id!)!)
    }
    const lista = busca
      ? ativos.filter((p) => combinaBusca(`${p.nome} ${p.codigo ?? ''}`, busca))
      : ativos.filter((p) => abaValida === TODOS || p.categoriaId === abaValida)
    return lista.sort(
      (a, b) =>
        (mapaCategorias.get(a.categoriaId)?.ordem ?? 0) - (mapaCategorias.get(b.categoriaId)?.ordem ?? 0) ||
        a.nome.localeCompare(b.nome),
    )
  }, [ativos, busca, abaValida, mapaCategorias, maisVendidos])

  // Na busca, lista corrida; nas abas, separado por grupo (Lata, Long neck, 600ml...).
  const secoes = useMemo(
    () =>
      busca || abaValida === MAIS_VENDIDOS
        ? [{ chave: 'lista', titulo: '', produtos: visiveis }]
        : agruparProdutos(visiveis, categorias, abaValida === TODOS),
    [busca, visiveis, categorias, abaValida],
  )

  /** Enter na busca: lança o produto com código exato, ou o único resultado. */
  const lancarPelaBusca = () => {
    const termo = normalizar(busca)
    const porCodigo = ativos.find((p) => p.codigo && normalizar(p.codigo) === termo)
    const produto = porCodigo ?? (visiveis.length === 1 ? visiveis[0] : undefined)
    if (produto) {
      aoTocar(produto)
      setBusca('')
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid gap-2 px-3 pt-3 md:px-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-suave" size={20} />
            <input
              ref={refBusca}
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') lancarPelaBusca()
                if (e.key === 'Escape' && busca) {
                  e.stopPropagation()
                  setBusca('')
                }
              }}
              placeholder="Buscar produto ou código  ( / )"
              className={`${classeCampo.replace('rounded-xl', 'rounded-full')} pr-11 pl-10`}
              enterKeyHint="go"
            />
            {busca && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setBusca('')}
                className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-suave"
              >
                <X size={20} />
              </button>
            )}
          </div>
          <BotaoAjuda />
        </div>

        {!busca && (
          <div className="rolagem-x -mx-3 flex gap-2 px-3 md:-mx-4 md:px-4">
            <Aba ativa={abaValida === TODOS} onClick={() => setAba(TODOS)}>
              Todos
            </Aba>
            {maisVendidos.length > 0 && (
              <Aba ativa={abaValida === MAIS_VENDIDOS} onClick={() => setAba(MAIS_VENDIDOS)}>
                Mais vendidos
              </Aba>
            )}
            {abas.map((c) => (
              <Aba key={c.id} ativa={abaValida === c.id} cor={c.cor} onClick={() => setAba(c.id!)}>
                {c.nome}
              </Aba>
            ))}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3 md:p-4">
        {ativos.length === 0 ? (
          <div className="rounded-2xl bg-superficie p-8 text-center text-suave">
            <p className="text-lg">Nenhum produto ativo.</p>
            <p>
              Cadastre produtos na tela{' '}
              <a href="#/produtos" className="font-semibold text-tinta underline">
                Produtos
              </a>
              .
            </p>
          </div>
        ) : visiveis.length === 0 ? (
          <p className="p-6 text-center text-suave">Nada encontrado para "{busca}".</p>
        ) : (
          <div className="grid gap-4">
            {secoes.map((secao) => (
              <section key={secao.chave} className="grid gap-2">
                {secao.titulo && (
                  <h3 className="px-1 text-[13px] font-semibold tracking-wide text-suave uppercase">{secao.titulo}</h3>
                )}
                <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3 xl:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
                  {secao.produtos.map((p) => {
                    const qtd = quantidades.get(p.id!) ?? 0
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => aoTocar(p)}
                        className={`relative flex flex-col gap-2 rounded-[22px] p-3.5 text-left text-white shadow-sm ring-1 ring-black/5 ring-inset transition-transform select-none motion-safe:active:scale-95 ${
                          p.foto ? 'aspect-square justify-end' : 'min-h-26 justify-between'
                        }`}
                        style={{
                          backgroundColor: corDoProduto(p.cor, mapaCategorias.get(p.categoriaId)?.cor),
                        }}
                      >
                        {p.foto && (
                          // Foto ao fundo; o degradê escuro embaixo mantém nome e preço legíveis.
                          <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[22px]">
                            <img src={p.foto} alt="" className="h-full w-full object-cover" draggable={false} />
                            <span className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-black/85 via-black/45 to-transparent" />
                          </span>
                        )}
                        <span
                          className={`relative text-base leading-tight font-bold ${p.foto ? 'line-clamp-2' : 'line-clamp-3'}`}
                        >
                          {p.nome}
                        </span>
                        <span className="num relative text-lg font-extrabold">{formatarMoeda(p.preco)}</span>
                        {qtd > 0 && (
                          <span className="num absolute -top-2 -right-2 flex h-8 min-w-8 items-center justify-center rounded-full bg-white px-2 text-base font-black text-gray-900 shadow-lg ring-2 ring-black/20">
                            {qtd}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Aba({
  ativa,
  cor,
  onClick,
  children,
}: {
  ativa: boolean
  cor?: string
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativa}
      className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap transition-colors ${
        ativa ? 'bg-texto text-fundo' : 'bg-superficie text-texto hover:bg-preenchimento'
      }`}
    >
      {cor && <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cor }} />}
      {children}
    </button>
  )
}
