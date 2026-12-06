import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle } from 'lucide-react'
import { db } from '../../db/banco'
import { useConfig } from '../../db/config'
import { deInputData, paraInputData } from '../../utils/data'
import { formatarMoeda, formatarPercentual } from '../../utils/dinheiro'
import { calcularLucro, intervaloPeriodo, PERIODOS, type Periodo } from '../../utils/lucro'
import { classificarMargem } from '../../utils/precificacao'
import { classeCampo, Rotulo } from '../Campo'
import { Cartao, Tabela } from '../fechamento/ResumoCaixaView'
import { Secao } from '../Secao'

const COR_MARGEM = { baixa: 'text-perigo', media: 'text-alerta', boa: 'text-sucesso' }

export function RelatorioLucro() {
  const config = useConfig()
  const [periodo, setPeriodo] = useState<Periodo>('hoje')
  const [de, setDe] = useState(paraInputData(Date.now()))
  const [ate, setAte] = useState(paraInputData(Date.now()))

  const { inicio, fim } = useMemo(() => {
    if (periodo !== 'personalizado') return intervaloPeriodo(periodo)
    const inicioPersonalizado = deInputData(de)
    const fimPersonalizado = new Date(deInputData(ate))
    fimPersonalizado.setDate(fimPersonalizado.getDate() + 1) // inclui o dia final inteiro
    return { inicio: inicioPersonalizado, fim: fimPersonalizado.getTime() }
  }, [periodo, de, ate])

  const vendas =
    useLiveQuery(() => db.vendas.where('criadaEm').between(inicio, fim, true, false).toArray(), [inicio, fim]) ?? []
  const r = calcularLucro(vendas)
  const cor = (margem: number) => COR_MARGEM[classificarMargem(margem, config.margemBaixa, config.margemMedia)]

  return (
    <div className="grid gap-4">
      <div className="rolagem-x -mx-4 flex gap-2 px-4 md:mx-0 md:flex-wrap md:px-0">
        {PERIODOS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriodo(p.id)}
            className={`min-h-11 shrink-0 rounded-full px-4 font-semibold whitespace-nowrap transition-colors ${
              periodo === p.id ? 'bg-texto text-fundo' : 'bg-superficie hover:bg-preenchimento'
            }`}
          >
            {p.rotulo}
          </button>
        ))}
      </div>

      {periodo === 'personalizado' && (
        <div className="grid max-w-md grid-cols-2 gap-3">
          <Rotulo texto="De">
            <input
              type="date"
              value={de}
              onChange={(e) => e.target.value && setDe(e.target.value)}
              className={classeCampo}
            />
          </Rotulo>
          <Rotulo texto="Até">
            <input
              type="date"
              value={ate}
              onChange={(e) => e.target.value && setAte(e.target.value)}
              className={classeCampo}
            />
          </Rotulo>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Cartao rotulo="Vendido" valor={formatarMoeda(r.receita)} />
        <Cartao rotulo="Custo dos produtos" valor={formatarMoeda(r.custo)} />
        <Cartao rotulo="Lucro bruto" valor={formatarMoeda(r.lucroBruto)} destaque className="col-span-2 sm:col-span-1">
          <div className={`num text-sm font-semibold ${cor(r.margem)}`}>margem {formatarPercentual(r.margem)}</div>
        </Cartao>
      </div>

      {r.produtosSemCusto.length > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-yellow-500/15 p-3 text-alerta">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" />
          <span>
            Vendidos sem custo cadastrado (o lucro deles aparece maior do que é): {r.produtosSemCusto.join(', ')}.
          </span>
        </p>
      )}

      {/* No computador: a conta do lucro ao lado do detalhe por produto. */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <Secao titulo="Como chegamos no lucro">
          <Tabela
            linhas={[
              [`Itens vendidos (${r.quantidadeVendas} vendas)`, formatarMoeda(r.receitaItens)],
              ['− Descontos', formatarMoeda(r.descontos)],
              ['+ Acréscimos / serviço', formatarMoeda(r.acrescimos)],
              ['= Vendido', formatarMoeda(r.receita)],
              ['− Custo dos produtos', formatarMoeda(r.custo)],
            ]}
            total={['Lucro bruto', formatarMoeda(r.lucroBruto)]}
          />
        </Secao>

        <Secao titulo="Lucro por produto" className="xl:col-span-2">
          {r.porProduto.length === 0 ? (
            <p className="text-suave">Nenhuma venda no período.</p>
          ) : (
            <>
              {/* Celular: lista de linhas, sem rolagem para o lado. */}
              <ul className="num grid sm:hidden">
                {r.porProduto.map((p) => (
                  <li
                    key={p.produtoId}
                    className="flex min-h-14 items-center gap-3 border-b border-borda py-2 last:border-0"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.nome}</span>
                      <span className="block text-sm text-suave">
                        {p.quantidade} un. · vendido {formatarMoeda(p.receita)}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-bold">{formatarMoeda(p.lucro)}</span>
                      <span className={`block text-sm font-semibold ${cor(p.margem)}`}>
                        {formatarPercentual(p.margem)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto sm:block">
                <table className="num w-full min-w-[36rem] text-left">
                  <thead className="text-sm text-suave">
                    <tr className="border-b border-borda">
                      <th className="py-2 font-semibold">Produto</th>
                      <th className="py-2 text-right font-semibold">Qtd.</th>
                      <th className="py-2 text-right font-semibold">Vendido</th>
                      <th className="py-2 text-right font-semibold">Custo</th>
                      <th className="py-2 text-right font-semibold">Lucro</th>
                      <th className="py-2 text-right font-semibold">Margem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.porProduto.map((p) => (
                      <tr key={p.produtoId} className="border-b border-borda last:border-0">
                        <td className="py-2 font-semibold">{p.nome}</td>
                        <td className="py-2 text-right">{p.quantidade}</td>
                        <td className="py-2 text-right">{formatarMoeda(p.receita)}</td>
                        <td className="py-2 text-right">{formatarMoeda(p.custo)}</td>
                        <td className="py-2 text-right font-bold">{formatarMoeda(p.lucro)}</td>
                        <td className={`py-2 text-right font-semibold ${cor(p.margem)}`}>
                          {formatarPercentual(p.margem)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Secao>
      </div>
    </div>
  )
}
