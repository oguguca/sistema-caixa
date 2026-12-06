import { useEffect, useMemo, useRef, useState } from 'react'
import { LockOpen, Percent } from 'lucide-react'
import { Botao } from '../components/Botao'
import { GradeProdutos } from '../components/caixa/GradeProdutos'
import { ModalAjustes } from '../components/caixa/ModalAjustes'
import { ModalPagamento } from '../components/caixa/ModalPagamento'
import { ModalVendaConcluida } from '../components/caixa/ModalVendaConcluida'
import { PainelComanda } from '../components/caixa/PainelComanda'
import { SeletorComandas } from '../components/caixa/SeletorComandas'
import { ModalAbrirCaixa } from '../components/fechamento/ModalAbrirCaixa'
import { useCaixaAberto } from '../db/caixa'
import { criarComanda, definirAjustes, lancarProduto, useComandas } from '../db/comandas'
import { useConfig } from '../db/config'
import { useAtalho } from '../hooks/useAtalho'
import { useTelaAcesa } from '../hooks/useTelaAcesa'
import { useCategorias, useProdutos } from '../db/produtos'
import { useMaisVendidos } from '../db/vendas'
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
  const [modal, setModal] = useState<'pagamento' | 'abrirCaixa' | 'ajustes' | null>(null)
  const [vendaConcluida, setVendaConcluida] = useState<Venda | null>(null)
  const caixa = useCaixaAberto()
  const config = useConfig()
  const maisVendidos = useMaisVendidos()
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
    navigator.vibrate?.(12) // toque curto de confirmação no celular (Android)
    const id = await garantirComanda()
    await lancarProduto(id, produto)
  }

  const servicoAtivo = ativa?.acrescimo?.tipo === 'percentual' && ativa.acrescimo.valor === config.taxaServico

  const alternarServico = () => {
    if (!ativa?.id) return
    definirAjustes(ativa.id, {
      desconto: ativa.desconto,
      acrescimo: servicoAtivo ? undefined : { tipo: 'percentual', valor: config.taxaServico },
    })
  }

  const cobrar = () => {
    if (!ativa || ativa.itens.length === 0 || modal) return
    setModal(caixa ? 'pagamento' : 'abrirCaixa')
  }

  const refBusca = useRef<HTMLInputElement>(null)
  useTelaAcesa()
  useAtalho('F2', cobrar, { emCampos: true })
  useAtalho('/', () => refBusca.current?.focus())
  useAtalho('F4', async () => setAtivaId(await criarComanda()), { emCampos: true })

  return (
    <div className="flex h-full min-h-0">
      <section className="flex min-w-0 flex-1 flex-col">
        {caixa === null && (
          <div className="flex flex-wrap items-center justify-between gap-2 m-3 mb-0 rounded-2xl bg-alerta/15 px-4 py-2">
            <span className="font-semibold">Caixa fechado. Abra o caixa para registrar vendas.</span>
            <Botao tamanho="sm" variante="primario" onClick={() => setModal('abrirCaixa')}>
              <LockOpen size={18} /> Abrir caixa
            </Botao>
          </div>
        )}
        <GradeProdutos
          produtos={produtos}
          categorias={categorias}
          quantidades={quantidades}
          aoTocar={lancar}
          refBusca={refBusca}
          maisVendidos={maisVendidos}
        />

        {/* Resumo fixo no celular */}
        <div className="px-3 pt-1 pb-2 md:hidden">
          <button
            type="button"
            onClick={() => setPainelAberto(true)}
            className="flex min-h-14 w-full items-center justify-between gap-3 rounded-full bg-destaque px-5 text-destaque-texto shadow-cartao"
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
        } w-full flex-col bg-superficie md:static md:z-auto md:m-3 md:flex md:w-80 md:overflow-hidden md:rounded-[26px] md:shadow-cartao lg:w-96`}
      >
        <PainelComanda
          comanda={ativa}
          totais={totais}
          topo={<SeletorComandas comandas={comandas ?? []} ativa={ativa} aoSelecionar={setAtivaId} />}
          ajustes={
            ativa && ativa.itens.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                <Botao tamanho="sm" onClick={() => setModal('ajustes')}>
                  <Percent size={16} /> Desconto
                  {totais.desconto > 0 && <span className="num text-sucesso">−{formatarMoeda(totais.desconto)}</span>}
                </Botao>
                <Botao
                  tamanho="sm"
                  variante={servicoAtivo ? 'primario' : 'secundario'}
                  onClick={alternarServico}
                  aria-pressed={servicoAtivo}
                >
                  Serviço {config.taxaServico}%
                </Botao>
              </div>
            ) : undefined
          }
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
      {modal === 'ajustes' && ativa && <ModalAjustes comanda={ativa} aoFechar={() => setModal(null)} />}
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
      {vendaConcluida && (
        <ModalVendaConcluida
          venda={vendaConcluida}
          aoFechar={() => setVendaConcluida(null)}
          aoCorrigir={(id) => {
            setVendaConcluida(null)
            setAtivaId(id)
          }}
        />
      )}
    </div>
  )
}
