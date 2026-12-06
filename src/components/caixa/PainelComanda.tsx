import { useState, type ReactNode } from 'react'
import { ChevronLeft, Minus, Plus, ReceiptText } from 'lucide-react'
import { alterarQuantidade } from '../../db/comandas'
import type { Comanda, ItemComanda } from '../../db/tipos'
import { quantidadeTotal, totalItem, type Totais } from '../../utils/comanda'
import { formatarMoeda } from '../../utils/dinheiro'
import { Botao } from '../Botao'
import { ModalItem } from './ModalItem'

interface Props {
  comanda?: Comanda
  totais: Totais
  /** Conteúdo do topo (seleção de comandas). */
  topo?: ReactNode
  /** Botões extras acima do total (desconto, serviço...). */
  ajustes?: ReactNode
  /** Abre o pagamento. Sem ele, o botão Cobrar não aparece. */
  aoCobrar?: () => void
  /** No celular, o painel abre por cima da grade e precisa de um botão de voltar. */
  aoVoltar?: () => void
}

export function PainelComanda({ comanda, totais, topo, ajustes, aoCobrar, aoVoltar }: Props) {
  const [itemAberto, setItemAberto] = useState<ItemComanda | null>(null)
  const itens = comanda?.itens ?? []

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 p-2">
        {aoVoltar && (
          <button
            type="button"
            onClick={aoVoltar}
            aria-label="Voltar aos produtos"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-preenchimento md:hidden"
          >
            <ChevronLeft size={28} />
          </button>
        )}
        <div className="min-w-0 flex-1">{topo}</div>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto px-3">
        {itens.length === 0 && (
          <li className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-suave">
            <ReceiptText size={40} />
            <span>Toque nos produtos para lançar.</span>
            <span className="max-w-60 text-sm">Depois, toque no item para mudar a quantidade (ex.: fardo de 12) ou anotar uma observação.</span>
          </li>
        )}
        {itens.map((item) => (
          <li key={item.uid} className="flex items-center gap-2 border-b border-borda py-2 last:border-0">
            <button type="button" onClick={() => setItemAberto(item)} className="min-w-0 flex-1 py-1 text-left">
              <span className="block truncate font-semibold">{item.nome}</span>
              {item.observacao && <span className="block truncate text-sm text-tinta">↳ {item.observacao}</span>}
              <span className="num block text-sm text-suave">{formatarMoeda(item.preco)} un.</span>
            </button>
            <div className="flex items-center">
              <BotaoQuantidade
                rotulo={`Diminuir ${item.nome}`}
                onClick={() => comanda && alterarQuantidade(comanda.id!, item.uid, -1)}
              >
                <Minus size={20} />
              </BotaoQuantidade>
              <span className="num w-9 text-center text-lg font-bold">{item.quantidade}</span>
              <BotaoQuantidade
                rotulo={`Aumentar ${item.nome}`}
                onClick={() => comanda && alterarQuantidade(comanda.id!, item.uid, 1)}
              >
                <Plus size={20} />
              </BotaoQuantidade>
            </div>
            <span className="num w-22 shrink-0 text-right font-bold">{formatarMoeda(totalItem(item))}</span>
          </li>
        ))}
      </ul>

      <div className="grid gap-3 border-t border-borda p-4">
        {ajustes}
        {(totais.desconto > 0 || totais.acrescimo > 0) && (
          <dl className="num grid grid-cols-[1fr_auto] gap-x-3 text-suave">
            <dt>Subtotal</dt>
            <dd className="text-right">{formatarMoeda(totais.subtotal)}</dd>
            {totais.desconto > 0 && (
              <>
                <dt>Desconto</dt>
                <dd className="text-right text-sucesso">− {formatarMoeda(totais.desconto)}</dd>
              </>
            )}
            {totais.acrescimo > 0 && (
              <>
                <dt>Acréscimo</dt>
                <dd className="text-right">+ {formatarMoeda(totais.acrescimo)}</dd>
              </>
            )}
          </dl>
        )}
        <div className="flex items-end justify-between gap-2">
          <span className="text-lg font-semibold text-suave">
            Total <span className="text-sm">({quantidadeTotal(itens)} itens)</span>
          </span>
          <span className="num text-4xl font-bold tracking-tight">{formatarMoeda(totais.total)}</span>
        </div>
        {aoCobrar && (
          <Botao variante="primario" tamanho="xl" onClick={aoCobrar} disabled={itens.length === 0} className="w-full">
            Cobrar <kbd className="rounded-md bg-black/10 px-1.5 text-sm font-semibold pointer-coarse:hidden">F2</kbd>
          </Botao>
        )}
      </div>

      {itemAberto && comanda && (
        <ModalItem comandaId={comanda.id!} item={itemAberto} aoFechar={() => setItemAberto(null)} />
      )}
    </div>
  )
}

function BotaoQuantidade({ rotulo, onClick, children }: { rotulo: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      onClick={onClick}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-preenchimento motion-safe:active:scale-90"
    >
      {children}
    </button>
  )
}
