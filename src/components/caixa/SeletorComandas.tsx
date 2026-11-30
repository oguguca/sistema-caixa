import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { criarComanda, excluirComanda, renomearComanda } from '../../db/comandas'
import type { Comanda } from '../../db/tipos'
import { calcularTotais, quantidadeTotal } from '../../utils/comanda'
import { formatarMoeda } from '../../utils/dinheiro'
import { Botao } from '../Botao'
import { CampoTexto } from '../Campo'
import { useConfirmar } from '../Confirmacao'
import { Modal } from '../Modal'

interface Props {
  comandas: Comanda[]
  ativa?: Comanda
  aoSelecionar: (id: number) => void
}

export function SeletorComandas({ comandas, ativa, aoSelecionar }: Props) {
  const confirmar = useConfirmar()
  const [renomeando, setRenomeando] = useState<Comanda | null>(null)

  const nova = async () => {
    const id = await criarComanda()
    aoSelecionar(id)
    const criada = { id, identificacao: '', itens: [], abertaEm: Date.now() }
    setRenomeando(criada)
  }

  const cancelar = async () => {
    if (!ativa?.id) return
    if (ativa.itens.length > 0) {
      const ok = await confirmar({
        titulo: 'Cancelar comanda?',
        mensagem: `"${ativa.identificacao}" tem ${quantidadeTotal(ativa.itens)} item(ns) lançado(s). Eles serão descartados e nenhuma venda será registrada.`,
        confirmar: 'Cancelar comanda',
        cancelar: 'Manter',
        perigo: true,
      })
      if (!ok) return
    }
    await excluirComanda(ativa.id)
  }

  return (
    <div className="grid gap-2">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {comandas.map((c) => {
          const selecionada = c.id === ativa?.id
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => aoSelecionar(c.id!)}
              className={`flex min-h-12 shrink-0 flex-col items-start justify-center rounded-xl border-2 px-3 leading-tight ${
                selecionada ? 'border-destaque bg-destaque/15' : 'border-borda bg-fundo'
              }`}
            >
              <span className="max-w-32 truncate text-sm font-bold">{c.identificacao}</span>
              <span className="num text-xs text-suave">{formatarMoeda(calcularTotais(c.itens, c.desconto, c.acrescimo).total)}</span>
            </button>
          )
        })}
        <button
          type="button"
          onClick={nova}
          className="flex min-h-12 shrink-0 items-center gap-1 rounded-xl border-2 border-dashed border-borda px-3 font-semibold text-suave hover:text-texto"
        >
          <Plus size={18} /> Nova
        </button>
      </div>

      {ativa && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRenomeando(ativa)}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 text-left hover:bg-superficie-2"
            title="Renomear comanda"
          >
            <span className="truncate text-xl font-bold">{ativa.identificacao}</span>
            <Pencil size={16} className="shrink-0 text-suave" />
          </button>
          <button
            type="button"
            onClick={cancelar}
            aria-label="Cancelar comanda"
            title="Cancelar comanda"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-perigo hover:bg-superficie-2"
          >
            <Trash2 size={20} />
          </button>
        </div>
      )}

      {renomeando && <ModalRenomear comanda={renomeando} aoFechar={() => setRenomeando(null)} />}
    </div>
  )
}

function ModalRenomear({ comanda, aoFechar }: { comanda: Comanda; aoFechar: () => void }) {
  const [nome, setNome] = useState(comanda.identificacao)

  const salvar = async () => {
    if (nome.trim()) await renomearComanda(comanda.id!, nome)
    aoFechar()
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Identificar comanda"
      largura="max-w-sm"
      rodape={
        <>
          <Botao onClick={aoFechar}>Pular</Botao>
          <Botao variante="primario" onClick={salvar}>
            Salvar
          </Botao>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          salvar()
        }}
      >
        <CampoTexto
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Mesa, nome do cliente ou número"
          aria-label="Identificação da comanda"
          autoFocus
        />
      </form>
    </Modal>
  )
}
