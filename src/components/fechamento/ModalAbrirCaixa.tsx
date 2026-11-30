import { useState } from 'react'
import { abrirCaixa } from '../../db/caixa'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { CampoMoeda, Rotulo } from '../Campo'
import { Modal } from '../Modal'

interface Props {
  aoFechar: () => void
  /** Chamado depois de abrir com sucesso. */
  aoAbrir?: () => void
}

export function ModalAbrirCaixa({ aoFechar, aoAbrir }: Props) {
  const avisar = useAvisar()
  const [fundo, setFundo] = useState(0)
  const [erro, setErro] = useState('')

  const abrir = async () => {
    try {
      await abrirCaixa(fundo)
      avisar('Caixa aberto')
      aoFechar()
      aoAbrir?.()
    } catch (falha) {
      setErro((falha as Error).message)
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Abrir caixa"
      largura="max-w-sm"
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" onClick={abrir}>
            Abrir caixa
          </Botao>
        </>
      }
    >
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          abrir()
        }}
      >
        <Rotulo texto="Fundo de troco" dica="Dinheiro que já está na gaveta ao começar o dia.">
          <CampoMoeda valor={fundo} aoMudar={setFundo} className="min-h-16 text-3xl font-bold" />
        </Rotulo>
        {erro && <p className="font-semibold text-perigo">{erro}</p>}
      </form>
    </Modal>
  )
}
