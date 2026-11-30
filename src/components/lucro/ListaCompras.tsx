import { useState } from 'react'
import { ArrowDown, ArrowUp, Calculator, Plus, Trash2 } from 'lucide-react'
import { custoAnterior, excluirCompra, useCompras } from '../../db/compras'
import type { Categoria, Compra, Produto } from '../../db/tipos'
import { formatarData } from '../../utils/data'
import { formatarMoeda } from '../../utils/dinheiro'
import { custoTotalCompra, totalUnidades } from '../../utils/precificacao'
import { Botao } from '../Botao'
import { useConfirmar } from '../Confirmacao'
import { SeletorProduto } from '../SeletorProduto'
import { ModalCompra } from './ModalCompra'

interface Props {
  produtos: Produto[]
  categorias: Categoria[]
  /** Abre a precificação com a compra. Sem ele, o botão não aparece. */
  aoPrecificar?: (compra: Compra) => void
}

export function ListaCompras({ produtos, categorias, aoPrecificar }: Props) {
  const compras = useCompras()
  const confirmar = useConfirmar()
  const [filtro, setFiltro] = useState<number | ''>('')
  const [lancando, setLancando] = useState(false)

  const nomes = new Map(produtos.map((p) => [p.id, p.nome]))
  const visiveis = filtro === '' ? compras : compras.filter((c) => c.produtoId === filtro)

  const excluir = async (c: Compra) => {
    const ok = await confirmar({
      titulo: 'Excluir compra?',
      mensagem: `A compra de ${nomes.get(c.produtoId) ?? 'produto'} em ${formatarData(c.data)} sai do histórico. O custo do produto não muda.`,
      confirmar: 'Excluir',
      perigo: true,
    })
    if (ok) await excluirCompra(c.id!)
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <SeletorProduto
          produtos={produtos}
          categorias={categorias}
          valor={filtro}
          aoMudar={setFiltro}
          vazio="Todos os produtos"
          className="max-w-sm flex-1"
          aria-label="Filtrar por produto"
        />
        <Botao variante="primario" onClick={() => setLancando(true)}>
          <Plus size={20} /> Lançar compra
        </Botao>
      </div>

      {visiveis.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borda p-8 text-center text-suave">
          <p className="text-lg">Nenhuma compra lançada{filtro !== '' ? ' para este produto' : ''}.</p>
          <p>Lance o que você comprou para o sistema calcular o custo por unidade e sugerir o preço.</p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {visiveis.map((c) => {
            const anterior = custoAnterior(compras, c)
            const variacao = anterior !== undefined ? c.custoUnitario - anterior : 0
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-borda bg-superficie p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-lg font-semibold">{nomes.get(c.produtoId) ?? 'Produto excluído'}</div>
                  <div className="num text-sm text-suave">
                    {formatarData(c.data)}
                    {c.fornecedor && ` · ${c.fornecedor}`} · {c.quantidadeEmbalagens} × {c.unidadesPorEmbalagem} un. ={' '}
                    {totalUnidades(c)} un. · pago {formatarMoeda(custoTotalCompra(c))}
                  </div>
                </div>
                <div className="text-right">
                  <div className="num text-xl font-bold">{formatarMoeda(c.custoUnitario)}</div>
                  <div className="text-xs text-suave">por unidade</div>
                  {variacao !== 0 && (
                    <div
                      className={`num flex items-center justify-end gap-0.5 text-sm font-semibold ${variacao > 0 ? 'text-perigo' : 'text-sucesso'}`}
                      title="Comparado com a compra anterior"
                    >
                      {variacao > 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                      {formatarMoeda(Math.abs(variacao))}
                    </div>
                  )}
                </div>
                <div className="flex gap-1">
                  {aoPrecificar && nomes.has(c.produtoId) && (
                    <Botao tamanho="sm" onClick={() => aoPrecificar(c)} title="Precificar com esta compra">
                      <Calculator size={18} /> Precificar
                    </Botao>
                  )}
                  <Botao tamanho="sm" variante="fantasma" aria-label="Excluir compra" onClick={() => excluir(c)} className="text-perigo">
                    <Trash2 size={18} />
                  </Botao>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {lancando && (
        <ModalCompra
          produtos={produtos}
          categorias={categorias}
          produtoInicial={filtro === '' ? undefined : filtro}
          aoFechar={() => setLancando(false)}
          aoSalvar={aoPrecificar}
        />
      )}
    </div>
  )
}
