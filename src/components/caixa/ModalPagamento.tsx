import { useState, type ReactNode } from 'react'
import { Banknote, CreditCard, Minus, Plus, QrCode, Users, Wallet, X } from 'lucide-react'
import type { Comanda, FormaPagamento, Venda } from '../../db/tipos'
import { finalizarVenda } from '../../db/vendas'
import { dividirConta, type Totais } from '../../utils/comanda'
import { formatarMoeda } from '../../utils/dinheiro'
import { CEDULAS, FORMAS, resolverPagamento, ROTULO_FORMA, type EntradaPagamento } from '../../utils/pagamento'
import { Botao } from '../Botao'
import { CampoMoeda } from '../Campo'
import { Modal } from '../Modal'

const ICONES: Record<FormaPagamento, ReactNode> = {
  dinheiro: <Banknote size={24} />,
  pix: <QrCode size={24} />,
  debito: <CreditCard size={24} />,
  credito: <Wallet size={24} />,
}

interface Props {
  comanda: Comanda
  totais: Totais
  aoFechar: () => void
  aoConcluir: (venda: Venda) => void
}

export function ModalPagamento({ comanda, totais, aoFechar, aoConcluir }: Props) {
  const total = totais.total
  const [entradas, setEntradas] = useState<EntradaPagamento[]>([])
  const [forma, setForma] = useState<FormaPagamento>('dinheiro')
  const [valor, setValor] = useState(0)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [pessoas, setPessoas] = useState(1)

  const antes = resolverPagamento(total, entradas)
  const restante = antes.falta
  const atual = valor > 0 ? [{ forma, valor }] : []
  const resultado = resolverPagamento(total, [...entradas, ...atual])
  const ehDinheiro = forma === 'dinheiro'
  const partes = dividirConta(total, pessoas)

  const trocarForma = (nova: FormaPagamento) => {
    setForma(nova)
    // Pix/cartão já vem com o valor restante; dinheiro começa vazio para digitar o recebido.
    setValor(nova === 'dinheiro' ? 0 : restante)
    setErro('')
  }

  const adicionarParcial = () => {
    if (valor <= 0) return
    setEntradas([...entradas, { forma, valor }])
    setValor(0)
    setForma(forma === 'dinheiro' ? 'pix' : 'dinheiro')
  }

  const finalizar = async () => {
    if (!resultado.completo || enviando) return
    setEnviando(true)
    setErro('')
    try {
      const venda = await finalizarVenda(comanda.id!, [...entradas, ...atual])
      aoConcluir(venda)
    } catch (falha) {
      setErro((falha as Error).message)
      setEnviando(false)
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={`Cobrar · ${comanda.identificacao}`}
      largura="max-w-xl"
      rodape={
        <>
          {valor > 0 && resultado.falta > 0 && (
            <Botao className="mr-auto" onClick={adicionarParcial}>
              + Outra forma
            </Botao>
          )}
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao
            variante="sucesso"
            tamanho="lg"
            onClick={finalizar}
            disabled={!resultado.completo || enviando}
            className="min-w-44"
          >
            Finalizar <kbd className="rounded bg-black/20 px-1.5 text-sm pointer-coarse:hidden">Enter</kbd>
          </Botao>
        </>
      }
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          finalizar()
        }}
      >
        <div className="flex items-end justify-between gap-3 rounded-2xl bg-superficie-2 p-4">
          <span className="text-lg font-semibold text-suave">Total</span>
          <span className="num text-5xl font-black">{formatarMoeda(total)}</span>
        </div>

        <div className="grid gap-2 rounded-2xl bg-superficie-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-semibold">
              <Users size={20} /> Dividir entre
            </span>
            <div className="flex items-center gap-1">
              <Botao tamanho="sm" aria-label="Menos pessoas" onClick={() => setPessoas(Math.max(1, pessoas - 1))} disabled={pessoas === 1}>
                <Minus size={18} />
              </Botao>
              <span className="num w-10 text-center text-xl font-bold">{pessoas}</span>
              <Botao tamanho="sm" aria-label="Mais pessoas" onClick={() => setPessoas(Math.min(50, pessoas + 1))}>
                <Plus size={18} />
              </Botao>
            </div>
          </div>
          {pessoas > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="num text-lg">
                <strong className="text-2xl">{formatarMoeda(partes[0])}</strong> por pessoa
                {partes[0] !== partes[pessoas - 1] && (
                  <span className="block text-sm text-suave">
                    ({partes.filter((p) => p === partes[0]).length} × {formatarMoeda(partes[0])} e{' '}
                    {partes.filter((p) => p !== partes[0]).length} × {formatarMoeda(partes[pessoas - 1])})
                  </span>
                )}
              </span>
              {restante > 0 && (
                <Botao tamanho="sm" variante="primario" onClick={() => setValor(Math.min(partes[0], restante))}>
                  Cobrar 1 parte
                </Botao>
              )}
            </div>
          )}
        </div>

        {entradas.length > 0 && (
          <div className="grid gap-2 rounded-2xl bg-superficie-2 p-3">
            {entradas.map((e, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold">
                  {ICONES[e.forma]} {ROTULO_FORMA[e.forma]}
                </span>
                <span className="flex items-center gap-1">
                  <span className="num font-bold">{formatarMoeda(e.valor)}</span>
                  <button
                    type="button"
                    aria-label="Remover pagamento"
                    onClick={() => setEntradas(entradas.filter((_, j) => j !== i))}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-suave hover:text-perigo"
                  >
                    <X size={18} />
                  </button>
                </span>
              </div>
            ))}
            <div className="flex justify-between border-t border-borda pt-2 text-lg">
              <span className="text-suave">Restante</span>
              <span className="num font-bold">{formatarMoeda(restante)}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Forma de pagamento">
          {FORMAS.map((f) => (
            <button
              key={f.forma}
              type="button"
              role="radio"
              aria-checked={forma === f.forma}
              onClick={() => trocarForma(f.forma)}
              className={`flex min-h-18 flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold transition-colors ${
                forma === f.forma ? 'bg-texto text-fundo' : 'bg-preenchimento text-texto hover:brightness-95'
              }`}
            >
              {ICONES[f.forma]}
              {f.rotulo}
            </button>
          ))}
        </div>

        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-suave">{ehDinheiro ? 'Valor recebido' : `Valor no ${ROTULO_FORMA[forma]}`}</span>
          <CampoMoeda valor={valor} aoMudar={setValor} className="min-h-16 text-3xl font-bold" />
        </label>

        {ehDinheiro && (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {CEDULAS.map((c) => (
              <Botao key={c} tamanho="lg" onClick={() => setValor(valor + c)} className="num">
                +{c / 100}
              </Botao>
            ))}
            <Botao tamanho="lg" onClick={() => setValor(restante)}>
              Exato
            </Botao>
            <Botao tamanho="lg" variante="fantasma" onClick={() => setValor(0)} disabled={valor === 0}>
              Limpar
            </Botao>
          </div>
        )}

        {resultado.excedente > 0 ? (
          <Destaque cor="perigo" rotulo="Acima do total" valor={resultado.excedente} />
        ) : resultado.troco > 0 ? (
          <Destaque cor="sucesso" rotulo="Troco" valor={resultado.troco} />
        ) : resultado.falta > 0 && (valor > 0 || entradas.length > 0) ? (
          <Destaque cor="perigo" rotulo="Falta" valor={resultado.falta} />
        ) : null}

        {erro && <p className="rounded-xl bg-perigo/15 px-3 py-2 font-semibold text-perigo">{erro}</p>}
      </form>
    </Modal>
  )
}

function Destaque({ cor, rotulo, valor }: { cor: 'sucesso' | 'perigo'; rotulo: string; valor: number }) {
  const classes = cor === 'sucesso' ? 'bg-sucesso/15 text-sucesso' : 'bg-perigo/15 text-perigo'
  return (
    <div className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${classes}`} aria-live="polite">
      <span className="text-2xl font-bold uppercase">{rotulo}</span>
      <span className="num text-5xl font-black">{formatarMoeda(valor)}</span>
    </div>
  )
}
