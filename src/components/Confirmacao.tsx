import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Botao } from './Botao'
import { Modal } from './Modal'

export interface OpcoesConfirmacao {
  titulo: string
  mensagem?: ReactNode
  confirmar?: string
  cancelar?: string
  perigo?: boolean
}

type Confirmar = (opcoes: OpcoesConfirmacao) => Promise<boolean>

const Contexto = createContext<Confirmar>(async () => false)

/** Fornece a função `confirmar()` para pedir confirmação antes de ações destrutivas. */
export function ConfirmacaoProvider({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<(OpcoesConfirmacao & { resolver: (ok: boolean) => void }) | null>(null)

  const confirmar = useCallback<Confirmar>(
    (opcoes) => new Promise((resolver) => setPedido({ ...opcoes, resolver })),
    [],
  )

  const responder = (ok: boolean) => {
    pedido?.resolver(ok)
    setPedido(null)
  }

  return (
    <Contexto.Provider value={confirmar}>
      {children}
      <Modal
        aberto={pedido !== null}
        aoFechar={() => responder(false)}
        titulo={pedido?.titulo ?? ''}
        largura="max-w-md"
        rodape={
          <>
            <Botao onClick={() => responder(false)}>{pedido?.cancelar ?? 'Voltar'}</Botao>
            <Botao variante={pedido?.perigo ? 'perigo' : 'primario'} data-autofocus onClick={() => responder(true)}>
              {pedido?.confirmar ?? 'Confirmar'}
            </Botao>
          </>
        }
      >
        <div className="text-lg">{pedido?.mensagem}</div>
      </Modal>
    </Contexto.Provider>
  )
}

export function useConfirmar(): Confirmar {
  return useContext(Contexto)
}
