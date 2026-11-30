import { useEffect, useMemo, useRef, useState } from 'react'
import { GradeProdutos } from '../components/caixa/GradeProdutos'
import { PainelComanda } from '../components/caixa/PainelComanda'
import { SeletorComandas } from '../components/caixa/SeletorComandas'
import { criarComanda, lancarProduto, useComandas } from '../db/comandas'
import { useCategorias, useProdutos } from '../db/produtos'
import type { Produto } from '../db/tipos'
import { calcularTotais, quantidadeTotal } from '../utils/comanda'
import { formatarMoeda } from '../utils/dinheiro'

const CHAVE_ATIVA = 'comandaAtiva'

export default function Caixa() {
  const produtos = useProdutos()
  const categorias = useCategorias()
  const comandas = useComandas()
  const [ativaId, setAtivaId] = useState<number | null>(() => Number(localStorage.getItem(CHAVE_ATIVA)) || null)
  const [painelAberto, setPainelAberto] = useState(false)
  const criando = useRef<Promise<number> | null>(null)

  const ativa = comandas?.find((c) => c.id === ativaId) ?? comandas?.[0]
  const totais = calcularTotais(ativa?.itens ?? [], ativa?.desconto, ativa?.acrescimo)

  useEffect(() => {
    if (ativa?.id) localStorage.setItem(CHAVE_ATIVA, String(ativa.id))
  }, [ativa?.id])

  const quantidades = useMemo(() => {
    const mapa = new Map<number, number>()
    for (const item of ativa?.itens ?? []) mapa.set(item.produtoId, (mapa.get(item.produtoId) ?? 0) + item.quantidade)
    return mapa
  }, [ativa])

  /** Garante que existe uma comanda ativa (cria uma se não houver). */
  const garantirComanda = async (): Promise<number> => {
    if (ativa?.id) return ativa.id
    if (!criando.current) {
      criando.current = criarComanda().finally(() => (criando.current = null))
    }
    const id = await criando.current
    setAtivaId(id)
    return id
  }

  const lancar = async (produto: Produto) => {
    const id = await garantirComanda()
    await lancarProduto(id, produto)
  }

  return (
    <div className="flex h-full min-h-0">
      <section className="flex min-w-0 flex-1 flex-col">
        <GradeProdutos produtos={produtos} categorias={categorias} quantidades={quantidades} aoTocar={lancar} />

        {/* Resumo fixo no celular */}
        <div className="border-t border-borda bg-superficie p-2 md:hidden">
          <button
            type="button"
            onClick={() => setPainelAberto(true)}
            className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-destaque px-4 text-destaque-texto"
          >
            <span className="truncate text-left font-semibold">
              {ativa?.identificacao ?? 'Comanda'} · {quantidadeTotal(ativa?.itens ?? [])} itens
            </span>
            <span className="num text-2xl font-black">{formatarMoeda(totais.total)}</span>
          </button>
        </div>
      </section>

      <aside
        className={`${
          painelAberto ? 'fixed inset-0 z-40 flex' : 'hidden'
        } w-full flex-col bg-superficie md:static md:z-auto md:flex md:w-80 md:border-l md:border-borda lg:w-96`}
      >
        <PainelComanda
          comanda={ativa}
          totais={totais}
          topo={<SeletorComandas comandas={comandas ?? []} ativa={ativa} aoSelecionar={setAtivaId} />}
          aoVoltar={() => setPainelAberto(false)}
        />
      </aside>
    </div>
  )
}
