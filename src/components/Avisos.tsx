import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type TipoAviso = 'sucesso' | 'erro' | 'info'
type Avisar = (mensagem: string, tipo?: TipoAviso) => void

interface Aviso {
  id: number
  mensagem: string
  tipo: TipoAviso
}

const CORES: Record<TipoAviso, string> = {
  sucesso: 'bg-[#1f7a36] text-white',
  erro: 'bg-[#d70015] text-white',
  info: 'vidro text-texto',
}

const Contexto = createContext<Avisar>(() => {})
let proximoId = 1

/** Mensagens curtas que somem sozinhas (ex.: "Produto salvo"). */
export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([])

  const avisar = useCallback<Avisar>((mensagem, tipo = 'sucesso') => {
    const id = proximoId++
    setAvisos((lista) => [...lista, { id, mensagem, tipo }])
    setTimeout(() => setAvisos((lista) => lista.filter((a) => a.id !== id)), tipo === 'erro' ? 5000 : 2500)
  }, [])

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {avisos.map((a) => (
          <div key={a.id} className={`rounded-full px-5 py-3 text-base font-semibold shadow-cartao ${CORES[a.tipo]}`}>
            {a.mensagem}
          </div>
        ))}
      </div>
    </Contexto.Provider>
  )
}

export function useAvisar(): Avisar {
  return useContext(Contexto)
}
