import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, RotateCcw } from 'lucide-react'
import { cancelarVenda } from '../../db/vendas'
import type { Venda } from '../../db/tipos'
import { formatarMoeda } from '../../utils/dinheiro'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { Modal } from '../Modal'

interface Props {
  venda: Venda
  aoFechar: () => void
  /** Chamado com a comanda recuperada quando o operador desfaz a venda para corrigir. */
  aoCorrigir: (comandaId: number) => void
}

/** Confirmação após finalizar: mostra o troco bem grande e permite desfazer na hora. */
export function ModalVendaConcluida({ venda, aoFechar, aoCorrigir }: Props) {
  const avisar = useAvisar()
  const refFechar = useRef(aoFechar)
  refFechar.current = aoFechar
  const [mexeu, setMexeu] = useState(false)

  useEffect(() => {
    // Sem troco, fecha sozinho; se o operador mexer na janela, espera ele decidir.
    if (venda.troco > 0 || mexeu) return
    const t = setTimeout(() => refFechar.current(), 2500)
    return () => clearTimeout(t)
  }, [venda, mexeu])

  const corrigir = async () => {
    try {
      const comandaId = await cancelarVenda(venda.id!, true)
      if (comandaId) aoCorrigir(comandaId)
      avisar('Venda desfeita. Os itens voltaram para a comanda.')
    } catch (falha) {
      avisar((falha as Error).message, 'erro')
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Venda registrada"
      largura="max-w-md"
      rodape={
        <div className="grid w-full grid-cols-[auto_1fr] gap-2" onPointerEnter={() => setMexeu(true)} onFocus={() => setMexeu(true)}>
          <Botao tamanho="lg" onClick={corrigir} title="Desfaz a venda e volta os itens para a comanda">
            <RotateCcw size={20} /> Corrigir
          </Botao>
          <Botao variante="primario" tamanho="lg" onClick={aoFechar} data-autofocus>
            OK
          </Botao>
        </div>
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
