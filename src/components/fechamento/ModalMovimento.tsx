import { useState } from 'react'
import { registrarMovimento } from '../../db/caixa'
import type { Movimento } from '../../db/tipos'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { CampoMoeda, CampoTexto, Rotulo } from '../Campo'
import { Modal } from '../Modal'

const TEXTOS = {
  sangria: { titulo: 'Sangria (retirada)', dica: 'Dinheiro tirado da gaveta (depósito, pagamento de fornecedor...).' },
  suprimento: { titulo: 'Suprimento (entrada)', dica: 'Dinheiro colocado na gaveta (mais troco, por exemplo).' },
}

export function ModalMovimento({ tipo, aoFechar }: { tipo: Movimento['tipo']; aoFechar: () => void }) {
  const avisar = useAvisar()
  const [valor, setValor] = useState(0)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')

  const salvar = async () => {
    try {
      await registrarMovimento(tipo, valor, motivo)
      avisar(tipo === 'sangria' ? 'Sangria registrada' : 'Suprimento registrado')
      aoFechar()
    } catch (falha) {
      setErro((falha as Error).message)
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={TEXTOS[tipo].titulo}
      largura="max-w-sm"
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" type="submit" form="form-movimento" disabled={valor <= 0}>
            Registrar
          </Botao>
        </>
      }
    >
      <form
        id="form-movimento"
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          salvar()
        }}
      >
        <Rotulo texto="Valor" dica={TEXTOS[tipo].dica}>
          <CampoMoeda valor={valor} aoMudar={setValor} className="min-h-16 text-3xl font-bold" />
        </Rotulo>
        <Rotulo texto="Motivo (opcional)">
          <CampoTexto value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: depósito no banco" />
        </Rotulo>
        {erro && <p className="font-semibold text-perigo">{erro}</p>}
      </form>
    </Modal>
  )
}
