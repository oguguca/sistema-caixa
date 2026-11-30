import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { definirObservacao, removerItem } from '../../db/comandas'
import type { ItemComanda } from '../../db/tipos'
import { formatarMoeda } from '../../utils/dinheiro'
import { totalItem } from '../../utils/comanda'
import { Botao } from '../Botao'
import { CampoTexto, Rotulo } from '../Campo'
import { Modal } from '../Modal'

const SUGESTOES = ['Sem gelo', 'Bem gelada', 'Com limão', 'Sem cebola', 'Sem sal', 'Para viagem']

interface Props {
  comandaId: number
  item: ItemComanda
  aoFechar: () => void
}

export function ModalItem({ comandaId, item, aoFechar }: Props) {
  const [observacao, setObservacao] = useState(item.observacao ?? '')

  const salvar = async () => {
    await definirObservacao(comandaId, item.uid, observacao)
    aoFechar()
  }

  const remover = async () => {
    await removerItem(comandaId, item.uid)
    aoFechar()
  }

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
          <Botao variante="primario" onClick={salvar}>
            Salvar
          </Botao>
        </>
      }
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          salvar()
        }}
      >
        <p className="num text-suave">
          {item.quantidade} × {formatarMoeda(item.preco)} = <strong className="text-texto">{formatarMoeda(totalItem(item))}</strong>
        </p>
        <Rotulo texto="Observação">
          <CampoTexto value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: sem gelo" autoFocus />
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
