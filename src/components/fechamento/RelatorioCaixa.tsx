import { ArrowLeft, Download, Printer } from 'lucide-react'
import { useDadosCaixa } from '../../db/caixa'
import { baixarArquivo, carimboArquivo } from '../../utils/arquivo'
import { formatarDataHora, formatarHora } from '../../utils/data'
import { formatarMoeda } from '../../utils/dinheiro'
import { calcularFechamento, conferir } from '../../utils/fechamento'
import { ROTULO_FORMA } from '../../utils/pagamento'
import { relatorioCaixaCsv } from '../../utils/relatorio'
import { Botao } from '../Botao'
import { Secao } from '../Secao'
import { ResumoCaixaView, Tabela } from './ResumoCaixaView'

/** Relatório completo de um caixa (aberto ou fechado), com impressão e exportação. */
export function RelatorioCaixa({ caixaId, aoVoltar }: { caixaId: number; aoVoltar: () => void }) {
  const dados = useDadosCaixa(caixaId)
  if (dados === undefined) return null
  if (dados === null) return <p className="p-6 text-suave">Caixa não encontrado.</p>

  const { caixa, vendas, movimentos } = dados
  const resumo = calcularFechamento(caixa, vendas, movimentos)
  const conferencia =
    caixa.valorContado !== undefined ? conferir(caixa.valorContado, caixa.valorEsperado ?? resumo.dinheiroEsperado) : null

  const exportar = () =>
    baixarArquivo(`caixa_${carimboArquivo(new Date(caixa.abertoEm))}.csv`, relatorioCaixaCsv(dados), 'text/csv')

  return (
    <div className="pb-6">
      <header className="nao-imprimir flex flex-wrap items-center gap-2 px-4 pt-4 pb-3 md:px-6 md:pt-6">
        <Botao variante="fantasma" onClick={aoVoltar}>
          <ArrowLeft size={20} /> Voltar
        </Botao>
        <div className="ml-auto flex gap-2">
          <Botao onClick={() => window.print()}>
            <Printer size={20} /> Imprimir
          </Botao>
          <Botao onClick={exportar}>
            <Download size={20} /> Exportar CSV
          </Botao>
        </div>
      </header>

      <div className="grid max-w-5xl gap-4 px-4 md:px-6">
        <div>
          <h1 className="text-2xl font-bold">Relatório de caixa</h1>
          <p className="num text-suave">
            {formatarDataHora(caixa.abertoEm)} até {caixa.fechadoEm ? formatarDataHora(caixa.fechadoEm) : 'agora (aberto)'}
          </p>
        </div>

        <ResumoCaixaView resumo={resumo} limiteProdutos={Infinity} />

        {conferencia && (
          <Secao titulo="Conferência">
            <Tabela
              linhas={[
                ['Esperado na gaveta', formatarMoeda(caixa.valorEsperado ?? resumo.dinheiroEsperado)],
                ['Contado', formatarMoeda(caixa.valorContado!)],
              ]}
              total={[
                conferencia.situacao === 'confere' ? 'Confere' : conferencia.situacao === 'sobra' ? 'Sobra' : 'Falta',
                formatarMoeda(Math.abs(conferencia.diferenca)),
              ]}
            />
          </Secao>
        )}

        {movimentos.length > 0 && (
          <Secao titulo="Sangrias e suprimentos">
            <Tabela
              linhas={movimentos.map((m) => [
                `${formatarHora(m.criadoEm)} · ${m.tipo}${m.motivo ? ` (${m.motivo})` : ''}`,
                `${m.tipo === 'sangria' ? '−' : '+'} ${formatarMoeda(m.valor)}`,
              ])}
            />
          </Secao>
        )}

        <Secao titulo={`Vendas (${vendas.length})`}>
          {vendas.length === 0 ? (
            <p className="text-suave">Nenhuma venda.</p>
          ) : (
            <ul className="grid gap-1">
              {vendas.map((v) => (
                <li key={v.id} className="num grid grid-cols-[3.5rem_1fr_auto] gap-x-3 border-b border-borda py-2 last:border-0">
                  <span className="text-suave">{formatarHora(v.criadaEm)}</span>
                  <span className="min-w-0">
                    <span className="font-semibold">{v.identificacao}</span>
                    <span className="block text-sm text-suave">
                      {v.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}
                    </span>
                    <span className="block text-sm text-suave">
                      {v.pagamentos.map((p) => `${ROTULO_FORMA[p.forma]} ${formatarMoeda(p.valor)}`).join(' + ')}
                      {v.troco > 0 && ` · troco ${formatarMoeda(v.troco)}`}
                    </span>
                  </span>
                  <span className="text-right font-bold">{formatarMoeda(v.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </Secao>
      </div>
    </div>
  )
}
