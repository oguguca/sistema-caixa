import { useState } from 'react'
import { ChevronRight, RotateCcw, Undo2 } from 'lucide-react'
import { cancelarVenda } from '../../db/vendas'
import type { Venda } from '../../db/tipos'
import { formatarHora } from '../../utils/data'
import { formatarMoeda } from '../../utils/dinheiro'
import { ROTULO_FORMA } from '../../utils/pagamento'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { useConfirmar } from '../Confirmacao'
import { Modal } from '../Modal'

interface Props {
  vendas: Venda[]
  /** No caixa aberto, tocar numa venda abre as opções de cancelar ou corrigir. */
  podeCancelar?: boolean
}

const descreverPagamento = (v: Venda) =>
  v.pagamentos.map((p) => `${ROTULO_FORMA[p.forma]} ${formatarMoeda(p.valor)}`).join(' + ') +
  (v.troco > 0 ? ` · troco ${formatarMoeda(v.troco)}` : '')

/** Lista de vendas de um caixa. Vendas canceladas aparecem riscadas. */
export function ListaVendas({ vendas, podeCancelar = false }: Props) {
  const [aberta, setAberta] = useState<Venda | null>(null)
  if (vendas.length === 0) return <p className="text-suave">Nenhuma venda.</p>

  return (
    <>
      <ul className="grid gap-1">
        {vendas.map((v) => {
          const cancelada = Boolean(v.canceladaEm)
          const conteudo = (
            <>
              <span className="text-suave">{formatarHora(v.criadaEm)}</span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="truncate">{v.identificacao}</span>
                  {cancelada && (
                    <span className="shrink-0 rounded-full bg-perigo/15 px-2 text-xs font-semibold text-perigo">Cancelada</span>
                  )}
                </span>
                <span className="block text-sm text-suave">{v.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}</span>
                <span className="block text-sm text-suave">{descreverPagamento(v)}</span>
              </span>
              <span className={`text-right font-bold ${cancelada ? 'text-suave line-through' : ''}`}>
                {formatarMoeda(v.total)}
              </span>
            </>
          )
          const classe = 'num grid w-full items-start gap-x-3 py-2 text-left'
          return (
            <li key={v.id} className="border-b border-borda last:border-0">
              {podeCancelar && !cancelada ? (
                <button
                  type="button"
                  onClick={() => setAberta(v)}
                  className={`${classe} grid-cols-[3.5rem_1fr_auto_1.25rem] rounded-xl px-1 hover:bg-preenchimento`}
                >
                  {conteudo}
                  <ChevronRight size={20} className="self-center text-suave" />
                </button>
              ) : (
                <div className={`${classe} grid-cols-[3.5rem_1fr_auto]`}>{conteudo}</div>
              )}
            </li>
          )
        })}
      </ul>
      {aberta && <ModalVenda venda={aberta} aoFechar={() => setAberta(null)} />}
    </>
  )
}

/** Detalhe da venda com as opções de corrigir (volta para comanda) ou cancelar de vez. */
function ModalVenda({ venda, aoFechar }: { venda: Venda; aoFechar: () => void }) {
  const avisar = useAvisar()
  const confirmar = useConfirmar()
  const [ocupado, setOcupado] = useState(false)

  const emDinheiro = venda.pagamentos.filter((p) => p.forma === 'dinheiro').reduce((s, p) => s + p.valor, 0)

  const executar = async (voltarParaComanda: boolean) => {
    if (!voltarParaComanda) {
      const ok = await confirmar({
        titulo: 'Cancelar venda?',
        mensagem: (
          <>
            <p>
              A venda de <strong>{formatarMoeda(venda.total)}</strong> sai do caixa e do lucro. O registro fica no
              histórico marcado como cancelado.
            </p>
            {emDinheiro > 0 && (
              <p className="mt-2 text-base text-suave">
                Devolva {formatarMoeda(emDinheiro)} em dinheiro ao cliente: o esperado na gaveta já desconta este valor.
              </p>
            )}
            {emDinheiro < venda.total && (
              <p className="mt-2 text-base text-suave">Pix e cartão precisam ser estornados no banco ou na maquininha.</p>
            )}
          </>
        ),
        confirmar: 'Cancelar venda',
        cancelar: 'Manter',
        perigo: true,
      })
      if (!ok) return
    }
    setOcupado(true)
    try {
      const comandaId = await cancelarVenda(venda.id!, voltarParaComanda)
      if (comandaId) {
        // Abre o caixa já com a comanda recuperada selecionada.
        localStorage.setItem('comandaAtiva', String(comandaId))
        location.hash = '#/caixa'
        avisar('Venda desfeita. Os itens voltaram para a comanda.')
      } else {
        avisar('Venda cancelada')
      }
      aoFechar()
    } catch (falha) {
      avisar((falha as Error).message, 'erro')
      setOcupado(false)
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={`${venda.identificacao} · ${formatarHora(venda.criadaEm)}`}
      largura="max-w-md"
      rodape={
        <>
          <Botao variante="fantasma" className="mr-auto text-perigo" onClick={() => executar(false)} disabled={ocupado}>
            <Undo2 size={20} /> Cancelar venda
          </Botao>
          <Botao variante="primario" onClick={() => executar(true)} disabled={ocupado} data-autofocus>
            <RotateCcw size={20} /> Corrigir
          </Botao>
        </>
      }
    >
      <div className="grid gap-3">
        <ul className="num grid gap-1">
          {venda.itens.map((i) => (
            <li key={i.uid} className="flex justify-between gap-3">
              <span>
                {i.quantidade}× {i.nome}
              </span>
              <span>{formatarMoeda(i.preco * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <div className="num grid gap-1 rounded-2xl bg-superficie-2 p-3">
          {venda.desconto > 0 && (
            <p className="flex justify-between text-suave">
              <span>Desconto</span>
              <span>− {formatarMoeda(venda.desconto)}</span>
            </p>
          )}
          {venda.acrescimo > 0 && (
            <p className="flex justify-between text-suave">
              <span>Acréscimo</span>
              <span>+ {formatarMoeda(venda.acrescimo)}</span>
            </p>
          )}
          <p className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{formatarMoeda(venda.total)}</span>
          </p>
          <p className="text-sm text-suave">{descreverPagamento(venda)}</p>
        </div>
        <p className="text-sm text-suave">
          <strong className="text-texto">Corrigir</strong> desfaz a venda e devolve os itens para uma comanda, para cobrar
          de novo (ex.: forma de pagamento errada). <strong className="text-texto">Cancelar venda</strong> desfaz de vez.
        </p>
      </div>
    </Modal>
  )
}
