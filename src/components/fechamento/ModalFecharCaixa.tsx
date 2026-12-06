import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { fecharCaixa } from '../../db/caixa'
import { formatarMoeda } from '../../utils/dinheiro'
import { conferir } from '../../utils/fechamento'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { CampoMoeda, Rotulo } from '../Campo'
import { Modal } from '../Modal'

interface Props {
  caixaId: number
  esperado: number
  comandasAbertas: number
  aoFechar: () => void
  aoConcluir: () => void
}

const SITUACAO = {
  confere: { texto: 'Confere', classe: 'bg-sucesso/15 text-sucesso' },
  sobra: { texto: 'Sobra', classe: 'bg-yellow-500/15 text-alerta' },
  falta: { texto: 'Falta', classe: 'bg-perigo/15 text-perigo' },
}

export function ModalFecharCaixa({ caixaId, esperado, comandasAbertas, aoFechar, aoConcluir }: Props) {
  const avisar = useAvisar()
  const [contado, setContado] = useState(0)
  const [informou, setInformou] = useState(false)
  const [erro, setErro] = useState('')
  const { diferenca, situacao } = conferir(contado, esperado)

  const confirmar = async () => {
    try {
      await fecharCaixa(caixaId, contado)
      avisar('Caixa fechado')
      aoConcluir()
    } catch (falha) {
      setErro((falha as Error).message)
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Fechar caixa"
      largura="max-w-md"
      rodape={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao variante="primario" type="submit" form="form-fechar-caixa" disabled={!informou}>
            Confirmar fechamento
          </Botao>
        </>
      }
    >
      <form
        id="form-fechar-caixa"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (informou) confirmar()
        }}
      >
        {comandasAbertas > 0 && (
          <p className="flex items-start gap-2 rounded-xl bg-yellow-500/15 p-3 text-alerta">
            <AlertTriangle size={20} className="mt-0.5 shrink-0" />
            Há {comandasAbertas} comanda(s) aberta(s) com itens. Elas continuam abertas e entram no próximo caixa.
          </p>
        )}

        <div className="flex items-end justify-between rounded-2xl bg-superficie-2 p-4">
          <span className="font-semibold text-suave">Esperado na gaveta</span>
          <span className="num text-3xl font-black">{formatarMoeda(esperado)}</span>
        </div>

        <Rotulo texto="Dinheiro contado na gaveta">
          <CampoMoeda
            valor={contado}
            aoMudar={(v) => {
              setContado(v)
              setInformou(true)
            }}
            className="min-h-16 text-3xl font-bold"
          />
        </Rotulo>

        {informou && (
          <div className={`flex items-center justify-between rounded-2xl px-4 py-3 ${SITUACAO[situacao].classe}`}>
            <span className="text-2xl font-bold uppercase">{SITUACAO[situacao].texto}</span>
            <span className="num text-4xl font-black">{formatarMoeda(Math.abs(diferenca))}</span>
          </div>
        )}

        {erro && <p className="font-semibold text-perigo">{erro}</p>}
      </form>
    </Modal>
  )
}
