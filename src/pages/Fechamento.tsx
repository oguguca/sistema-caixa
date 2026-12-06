import { useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, ChevronRight, FileText, Lock, LockOpen, Trash2 } from 'lucide-react'
import { Botao } from '../components/Botao'
import { Cabecalho } from '../components/Cabecalho'
import { useConfirmar } from '../components/Confirmacao'
import { ModalAbrirCaixa } from '../components/fechamento/ModalAbrirCaixa'
import { ModalFecharCaixa } from '../components/fechamento/ModalFecharCaixa'
import { ListaVendas } from '../components/fechamento/ListaVendas'
import { ModalLimparTudo } from '../components/fechamento/ModalLimparTudo'
import { ModalMovimento } from '../components/fechamento/ModalMovimento'
import { RelatorioCaixa } from '../components/fechamento/RelatorioCaixa'
import { ResumoCaixaView } from '../components/fechamento/ResumoCaixaView'
import { LembreteBackup } from '../components/LembreteBackup'
import { Secao } from '../components/Secao'
import { excluirMovimento, useCaixaAberto, useCaixasFechados, useDadosCaixa } from '../db/caixa'
import { useComandas } from '../db/comandas'
import type { Caixa, Movimento } from '../db/tipos'
import { formatarDataHora, formatarHora } from '../utils/data'
import { formatarMoeda } from '../utils/dinheiro'
import { calcularFechamento, conferir } from '../utils/fechamento'

export default function Fechamento() {
  const caixa = useCaixaAberto()
  const [abrindo, setAbrindo] = useState(false)
  const [relatorio, setRelatorio] = useState<number | null>(null)
  const [limpando, setLimpando] = useState(false)

  if (relatorio !== null) return <RelatorioCaixa caixaId={relatorio} aoVoltar={() => setRelatorio(null)} />

  return (
    <div className="pb-6">
      <Cabecalho titulo="Fechamento de Caixa" />
      <div className="grid grid-cols-1 gap-5 px-4 md:px-6">
        <LembreteBackup />
        {caixa === null && (
          <Secao titulo="Caixa fechado">
            <p className="text-suave">Abra o caixa informando o fundo de troco para começar a vender.</p>
            <div>
              <Botao variante="primario" tamanho="lg" onClick={() => setAbrindo(true)}>
                <LockOpen size={22} /> Abrir caixa
              </Botao>
            </div>
          </Secao>
        )}
        {caixa && <CaixaAtual caixa={caixa} aoVerRelatorio={setRelatorio} />}
        {/* No computador: histórico e "limpar tudo" lado a lado. */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
          <Historico aoAbrir={setRelatorio} />
          <Secao titulo="Limpar tudo">
            <p className="text-suave">
              Apaga todas as vendas, o caixa aberto, os fechamentos anteriores, as sangrias/suprimentos e as comandas
              abertas. Use para entregar o sistema zerado ou começar do zero. Produtos continuam cadastrados.
            </p>
            <div>
              <Botao variante="perigo" onClick={() => setLimpando(true)}>
                <Trash2 size={20} /> Limpar tudo
              </Botao>
            </div>
          </Secao>
        </div>
      </div>
      {abrindo && <ModalAbrirCaixa aoFechar={() => setAbrindo(false)} />}
      {limpando && <ModalLimparTudo aoFechar={() => setLimpando(false)} />}
    </div>
  )
}

function CaixaAtual({ caixa, aoVerRelatorio }: { caixa: Caixa; aoVerRelatorio: (id: number) => void }) {
  const dados = useDadosCaixa(caixa.id)
  const comandas = useComandas()
  const confirmar = useConfirmar()
  const [novoMovimento, setNovoMovimento] = useState<Movimento['tipo'] | null>(null)
  const [fechando, setFechando] = useState(false)

  if (!dados) return null
  const { movimentos } = dados
  const resumo = calcularFechamento(dados.caixa, dados.vendas, movimentos)
  const comandasComItens = (comandas ?? []).filter((c) => c.itens.length > 0).length

  const excluir = async (m: Movimento) => {
    const ok = await confirmar({
      titulo: `Excluir ${m.tipo}?`,
      mensagem: `${formatarMoeda(m.valor)} das ${formatarHora(m.criadoEm)} será removida do caixa.`,
      confirmar: 'Excluir',
      perigo: true,
    })
    if (ok) await excluirMovimento(m.id!)
  }

  return (
    // No computador: números do caixa à esquerda, movimentações e vendas à direita.
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
      <div className="grid grid-cols-1 gap-5">
        <Secao
          titulo="Caixa aberto"
          acoes={
            <div className="flex flex-wrap gap-2">
              <Botao onClick={() => aoVerRelatorio(caixa.id!)}>
                <FileText size={20} /> Relatório
              </Botao>
              <Botao variante="primario" onClick={() => setFechando(true)}>
                <Lock size={20} /> Fechar caixa
              </Botao>
            </div>
          }
        >
          <p className="num text-suave">
            Aberto em {formatarDataHora(caixa.abertoEm)} com fundo de troco de{' '}
            <strong className="text-texto">{formatarMoeda(caixa.fundoInicial)}</strong>.
          </p>
        </Secao>

        <ResumoCaixaView resumo={resumo} />
      </div>

      <div className="grid grid-cols-1 gap-5">
        <Secao
          titulo="Sangrias e suprimentos"
          acoes={
            <div className="flex flex-wrap gap-2">
              <Botao onClick={() => setNovoMovimento('sangria')}>
                <ArrowUpCircle size={20} className="text-perigo" /> Sangria
              </Botao>
              <Botao onClick={() => setNovoMovimento('suprimento')}>
                <ArrowDownCircle size={20} className="text-sucesso" /> Suprimento
              </Botao>
            </div>
          }
        >
          {movimentos.length === 0 ? (
            <p className="text-suave">Nenhuma movimentação neste caixa.</p>
          ) : (
            <ul className="grid gap-1">
              {movimentos.map((m) => (
                <li key={m.id} className="flex items-center gap-3 border-b border-borda py-2 last:border-0">
                  <span className="num w-14 text-suave">{formatarHora(m.criadoEm)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold capitalize">{m.tipo}</span>
                    {m.motivo && <span className="block truncate text-sm text-suave">{m.motivo}</span>}
                  </span>
                  <span className={`num font-bold ${m.tipo === 'sangria' ? 'text-perigo' : 'text-sucesso'}`}>
                    {m.tipo === 'sangria' ? '−' : '+'} {formatarMoeda(m.valor)}
                  </span>
                  <button
                    type="button"
                    aria-label="Excluir movimentação"
                    onClick={() => excluir(m)}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-suave hover:text-perigo"
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Secao>

        <Secao titulo={`Vendas deste caixa (${resumo.quantidadeVendas})`}>
          <p className="-mt-1 text-sm text-suave">Toque numa venda para corrigir a forma de pagamento ou cancelar.</p>
          <ListaVendas vendas={[...dados.vendas].reverse()} podeCancelar />
        </Secao>
      </div>

      {novoMovimento && <ModalMovimento tipo={novoMovimento} aoFechar={() => setNovoMovimento(null)} />}
      {fechando && (
        <ModalFecharCaixa
          caixaId={caixa.id!}
          esperado={resumo.dinheiroEsperado}
          comandasAbertas={comandasComItens}
          aoFechar={() => setFechando(false)}
          aoConcluir={() => {
            setFechando(false)
            aoVerRelatorio(caixa.id!)
          }}
        />
      )}
    </div>
  )
}

function Historico({ aoAbrir }: { aoAbrir: (id: number) => void }) {
  const caixas = useCaixasFechados()
  const [limite, setLimite] = useState(20)

  return (
    <Secao titulo="Fechamentos anteriores">
      {caixas.length === 0 ? (
        <p className="text-suave">Nenhum caixa fechado ainda.</p>
      ) : (
        <ul className="grid gap-1">
          {caixas.slice(0, limite).map((c) => {
            const conferencia =
              c.valorContado !== undefined && c.valorEsperado !== undefined
                ? conferir(c.valorContado, c.valorEsperado)
                : null
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => aoAbrir(c.id!)}
                  className="num flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-preenchimento"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{formatarDataHora(c.abertoEm)}</span>
                    <span className="block text-sm text-suave">
                      até {c.fechadoEm ? formatarDataHora(c.fechadoEm) : '—'}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-bold">{formatarMoeda(c.totalVendido ?? 0)}</span>
                    {conferencia && (
                      <span
                        className={`block text-sm ${
                          conferencia.situacao === 'confere'
                            ? 'text-sucesso'
                            : conferencia.situacao === 'sobra'
                              ? 'text-alerta'
                              : 'text-perigo'
                        }`}
                      >
                        {conferencia.situacao === 'confere'
                          ? 'confere'
                          : `${conferencia.situacao} ${formatarMoeda(Math.abs(conferencia.diferenca))}`}
                      </span>
                    )}
                  </span>
                  <ChevronRight size={20} className="text-suave" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {caixas.length > limite && (
        <div>
          <Botao onClick={() => setLimite(limite + 20)}>Ver mais</Botao>
        </div>
      )}
    </Secao>
  )
}
