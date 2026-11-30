import { useEffect, useMemo, useRef, useState } from 'react'
import { LockOpen } from 'lucide-react'
import { Botao } from '../components/Botao'
import { GradeProdutos } from '../components/caixa/GradeProdutos'
import { ModalPagamento } from '../components/caixa/ModalPagamento'
import { ModalVendaConcluida } from '../components/caixa/ModalVendaConcluida'
import { PainelComanda } from '../components/caixa/PainelComanda'
import { SeletorComandas } from '../components/caixa/SeletorComandas'
import { ModalAbrirCaixa } from '../components/fechamento/ModalAbrirCaixa'
import { useCaixaAberto } from '../db/caixa'
import { criarComanda, lancarProduto, useComandas } from '../db/comandas'
import { useCategorias, useProdutos } from '../db/produtos'
import type { Produto, Venda } from '../db/tipos'
import { calcularTotais, quantidadeTotal } from '../utils/comanda'
import { formatarMoeda } from '../utils/dinheiro'

const CHAVE_ATIVA = 'comandaAtiva'

export default function Caixa() {
  const produtos = useProdutos()
  const categorias = useCategorias()
  const comandas = useComandas()
  const [ativaId, setAtivaId] = useState<number | null>(() => Number(localStorage.getItem(CHAVE_ATIVA)) || null)
  const [painelAberto, setPainelAberto] = useState(false)
  const [modal, setModal] = useState<'pagamento' | 'abrirCaixa' | null>(null)
  const [vendaConcluida, setVendaConcluida] = useState<Venda | null>(null)
  const caixa = useCaixaAberto()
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

  const cobrar = () => {
    if (!ativa || ativa.itens.length === 0 || modal) return
    setModal(caixa ? 'pagamento' : 'abrirCaixa')
  }

  // F2 abre o pagamento. O ref evita registrar o atalho de novo a cada render.
  const refCobrar = useRef(cobrar)
  refCobrar.current = cobrar
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault()
        refCobrar.current()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  return (
    <div className="flex h-full min-h-0">
      <section className="flex min-w-0 flex-1 flex-col">
        {caixa === null && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borda bg-alerta/15 px-4 py-2">
            <span className="font-semibold">Caixa fechado. Abra o caixa para registrar vendas.</span>
            <Botao tamanho="sm" variante="primario" onClick={() => setModal('abrirCaixa')}>
              <LockOpen size={18} /> Abrir caixa
            </Botao>
          </div>
        )}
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
          aoCobrar={cobrar}
          aoVoltar={() => setPainelAberto(false)}
        />
      </aside>

      {modal === 'abrirCaixa' && (
        <ModalAbrirCaixa
          aoFechar={() => setModal(null)}
          aoAbrir={() => ativa && ativa.itens.length > 0 && setModal('pagamento')}
        />
      )}
      {modal === 'pagamento' && ativa && (
        <ModalPagamento
          comanda={ativa}
          totais={totais}
          aoFechar={() => setModal(null)}
          aoConcluir={(venda) => {
            setModal(null)
            setPainelAberto(false)
            setVendaConcluida(venda)
          }}
        />
      )}
      {vendaConcluida && <ModalVendaConcluida venda={vendaConcluida} aoFechar={() => setVendaConcluida(null)} />}
    </div>
  )
}
