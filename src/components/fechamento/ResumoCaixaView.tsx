import type { ReactNode } from 'react'
import type { ResumoCaixa } from '../../utils/fechamento'
import { formatarMoeda } from '../../utils/dinheiro'
import { FORMAS } from '../../utils/pagamento'
import { Secao } from '../Secao'

/** Números do caixa: vendas, formas de pagamento, gaveta e mais vendidos. */
export function ResumoCaixaView({ resumo, limiteProdutos = 10 }: { resumo: ResumoCaixa; limiteProdutos?: number }) {
  return (
    <>
      {/* No celular: total em cima, ocupando a linha; vendas e ticket lado a lado. */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Cartao
          rotulo="Total vendido"
          valor={formatarMoeda(resumo.totalVendido)}
          destaque
          className="col-span-2 sm:col-span-1"
        />
        <Cartao rotulo="Vendas" valor={String(resumo.quantidadeVendas)} />
        <Cartao rotulo="Ticket médio" valor={formatarMoeda(resumo.ticketMedio)} />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Secao titulo="Por forma de pagamento">
          <Tabela
            linhas={[
              ...FORMAS.map((f) => [f.rotulo, formatarMoeda(resumo.porForma[f.forma])] as [string, string]),
              ...(resumo.descontos > 0
                ? [['Descontos dados', `− ${formatarMoeda(resumo.descontos)}`] as [string, string]]
                : []),
              ...(resumo.acrescimos > 0
                ? [['Acréscimos / serviço', formatarMoeda(resumo.acrescimos)] as [string, string]]
                : []),
              ...(resumo.quantidadeCanceladas > 0
                ? [
                    [
                      `Canceladas (${resumo.quantidadeCanceladas})`,
                      `${formatarMoeda(resumo.totalCancelado)} fora do total`,
                    ] as [string, string],
                  ]
                : []),
            ]}
          />
        </Secao>

        <Secao titulo="Dinheiro na gaveta">
          <Tabela
            linhas={[
              ['Fundo inicial', formatarMoeda(resumo.fundoInicial)],
              ['+ Recebido em dinheiro', formatarMoeda(resumo.recebidoDinheiro)],
              ['− Trocos', formatarMoeda(resumo.trocos)],
              ['− Sangrias', formatarMoeda(resumo.sangrias)],
              ['+ Suprimentos', formatarMoeda(resumo.suprimentos)],
            ]}
            total={['Esperado na gaveta', formatarMoeda(resumo.dinheiroEsperado)]}
          />
        </Secao>
      </div>

      <Secao titulo="Produtos mais vendidos">
        {resumo.maisVendidos.length === 0 ? (
          <p className="text-suave">Nenhuma venda ainda.</p>
        ) : (
          <ol className="grid gap-1">
            {resumo.maisVendidos.slice(0, limiteProdutos).map((p, i) => (
              <li key={p.produtoId} className="num flex items-center gap-3 border-b border-borda py-1.5 last:border-0">
                <span className="w-6 text-right text-suave">{i + 1}.</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{p.nome}</span>
                <span className="w-16 text-right">{p.quantidade} un.</span>
                <span className="w-28 text-right font-bold">{formatarMoeda(p.total)}</span>
              </li>
            ))}
          </ol>
        )}
      </Secao>
    </>
  )
}

export function Cartao({
  rotulo,
  valor,
  destaque,
  className = '',
  children,
}: {
  rotulo: string
  valor: string
  destaque?: boolean
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={`min-w-0 rounded-[22px] bg-superficie p-4 md:p-5 ${className}`}>
      <div className="text-sm font-semibold text-suave">{rotulo}</div>
      <div className={`num mt-1 truncate text-2xl font-black md:text-3xl ${destaque ? 'text-tinta' : ''}`}>{valor}</div>
      {children}
    </div>
  )
}

export function Tabela({ linhas, total }: { linhas: [string, string][]; total?: [string, string] }) {
  return (
    <dl className="num grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5">
      {linhas.map(([rotulo, valor]) => (
        <div key={rotulo} className="contents">
          <dt className="text-suave">{rotulo}</dt>
          <dd className="text-right font-semibold">{valor}</dd>
        </div>
      ))}
      {total && (
        <div className="contents">
          <dt className="mt-1 border-t border-borda pt-2 text-lg font-bold">{total[0]}</dt>
          <dd className="mt-1 border-t border-borda pt-2 text-right text-xl font-black text-tinta">{total[1]}</dd>
        </div>
      )}
    </dl>
  )
}
