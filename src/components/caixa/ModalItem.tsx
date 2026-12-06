import { useState } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { definirObservacao, definirQuantidade, removerItem } from '../../db/comandas'
import type { ItemComanda } from '../../db/tipos'
import { formatarMoeda } from '../../utils/dinheiro'
import { Botao } from '../Botao'
import { CampoNumero, CampoTexto, Rotulo } from '../Campo'
import { Modal } from '../Modal'

const SUGESTOES = ['Sem gelo', 'Bem gelada', 'Com limão', 'Sem cebola', 'Sem sal', 'Para viagem']

/** Quantidades comuns de fardo/caixa, para lançar de uma vez. */
const FARDOS = [6, 12, 15, 24]

interface Props {
  comandaId: number
  item: ItemComanda
  aoFechar: () => void
}

export function ModalItem({ comandaId, item, aoFechar }: Props) {
  const [observacao, setObservacao] = useState(item.observacao ?? '')
  const [quantidade, setQuantidade] = useState(item.quantidade)

  const salvar = async () => {
    if (quantidade !== item.quantidade) await definirQuantidade(comandaId, item.uid, quantidade)
    if (quantidade > 0) await definirObservacao(comandaId, item.uid, observacao)
    aoFechar()
  }

  const remover = async () => {
    await removerItem(comandaId, item.uid)
    aoFechar()
  }

  const passo = (delta: number) => setQuantidade((q) => Math.max(0, Math.min(999, q + delta)))

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={item.nome}
      largura="max-w-md"
      rodape={
        <>
          <Botao variante="fantasma" className="mr-auto text-perigo" onClick={remover}>
            <Trash2 size={20} /> Remover item
          </Botao>
          <Botao variante="primario" type="submit" form="form-item">
            Salvar
          </Botao>
        </>
      }
    >
      <form
        id="form-item"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          salvar()
        }}
      >
        <div className="grid gap-2">
          <span className="px-1 text-sm font-medium text-suave">Quantidade</span>
          <div className="flex items-center gap-2">
            <Botao tamanho="lg" aria-label="Diminuir" onClick={() => passo(-1)} className="w-14 px-0">
              <Minus size={22} />
            </Botao>
            <CampoNumero
              valor={quantidade}
              aoMudar={(v) => setQuantidade(Math.max(0, Math.min(999, Math.floor(v))))}
              casas={0}
              inputMode="numeric"
              aria-label="Quantidade"
              className="text-center text-2xl font-bold"
            />
            <Botao tamanho="lg" aria-label="Aumentar" onClick={() => passo(1)} className="w-14 px-0">
              <Plus size={22} />
            </Botao>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-suave">Fardo/caixa:</span>
            {FARDOS.map((n) => (
              <Botao key={n} tamanho="sm" variante={quantidade === n ? 'primario' : 'secundario'} onClick={() => setQuantidade(n)}>
                {n}
              </Botao>
            ))}
          </div>
          <p className="num px-1 text-suave">
            {quantidade} × {formatarMoeda(item.preco)} ={' '}
            <strong className="text-texto">{formatarMoeda(item.preco * quantidade)}</strong>
            {quantidade === 0 && <span className="text-perigo"> · o item será removido</span>}
          </p>
        </div>

        <Rotulo texto="Observação">
          <CampoTexto value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: sem gelo" />
        </Rotulo>
        <div className="flex flex-wrap gap-2">
          {SUGESTOES.map((s) => (
            <Botao key={s} tamanho="sm" onClick={() => setObservacao(s)}>
              {s}
            </Botao>
          ))}
        </div>
      </form>
    </Modal>
  )
}
