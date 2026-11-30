import { useState } from 'react'
import { ArrowDownCircle, ArrowUpCircle, LockOpen, Trash2 } from 'lucide-react'
import { Botao } from '../components/Botao'
import { Cabecalho } from '../components/Cabecalho'
import { useConfirmar } from '../components/Confirmacao'
import { ModalAbrirCaixa } from '../components/fechamento/ModalAbrirCaixa'
import { ModalMovimento } from '../components/fechamento/ModalMovimento'
import { Secao } from '../components/Secao'
import { excluirMovimento, useCaixaAberto, useMovimentos } from '../db/caixa'
import type { Caixa, Movimento } from '../db/tipos'
import { formatarDataHora, formatarHora } from '../utils/data'
import { formatarMoeda } from '../utils/dinheiro'

export default function Fechamento() {
  const caixa = useCaixaAberto()
  const [abrindo, setAbrindo] = useState(false)

  return (
    <div className="pb-6">
      <Cabecalho titulo="Fechamento de Caixa" />
      <div className="grid max-w-5xl gap-4 px-4 md:px-6">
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
        {caixa && <CaixaAtual caixa={caixa} />}
      </div>
      {abrindo && <ModalAbrirCaixa aoFechar={() => setAbrindo(false)} />}
    </div>
  )
}

function CaixaAtual({ caixa }: { caixa: Caixa }) {
  const movimentos = useMovimentos(caixa.id)
  const confirmar = useConfirmar()
  const [novoMovimento, setNovoMovimento] = useState<Movimento['tipo'] | null>(null)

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
    <>
      <Secao titulo="Caixa aberto">
        <p className="num text-suave">
          Aberto em {formatarDataHora(caixa.abertoEm)} com fundo de troco de{' '}
          <strong className="text-texto">{formatarMoeda(caixa.fundoInicial)}</strong>.
        </p>
      </Secao>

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
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-suave hover:text-perigo"
                >
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Secao>

      {novoMovimento && <ModalMovimento tipo={novoMovimento} aoFechar={() => setNovoMovimento(null)} />}
    </>
  )
}
