import { useEffect, useRef } from 'react'
import { CheckCircle2 } from 'lucide-react'
import type { Venda } from '../../db/tipos'
import { formatarMoeda } from '../../utils/dinheiro'
import { Botao } from '../Botao'
import { Modal } from '../Modal'

/** Confirmação após finalizar: mostra o troco bem grande para o operador conferir. */
export function ModalVendaConcluida({ venda, aoFechar }: { venda: Venda; aoFechar: () => void }) {
  const refFechar = useRef(aoFechar)
  refFechar.current = aoFechar

  useEffect(() => {
    if (venda.troco > 0) return // com troco, só fecha quando o operador confirmar
    const t = setTimeout(() => refFechar.current(), 1800)
    return () => clearTimeout(t)
  }, [venda])

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Venda registrada"
      largura="max-w-md"
      rodape={
        <Botao variante="primario" tamanho="lg" onClick={aoFechar} data-autofocus className="w-full">
          OK
        </Botao>
      }
    >
      <div className="grid justify-items-center gap-2 py-2 text-center">
        <CheckCircle2 size={56} className="text-sucesso" />
        <p className="num text-lg text-suave">
          {venda.identificacao} · {formatarMoeda(venda.total)}
        </p>
        {venda.troco > 0 && (
          <>
            <p className="mt-2 text-2xl font-bold uppercase text-sucesso">Troco</p>
            <p className="num text-6xl font-black text-sucesso">{formatarMoeda(venda.troco)}</p>
            <p className="num text-suave">Recebido {formatarMoeda(venda.recebidoDinheiro)}</p>
          </>
        )}
      </div>
    </Modal>
  )
}
