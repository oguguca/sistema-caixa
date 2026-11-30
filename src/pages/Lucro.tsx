import { useState } from 'react'
import { Cabecalho } from '../components/Cabecalho'
import { ListaCompras } from '../components/lucro/ListaCompras'
import { useCategorias, useProdutos } from '../db/produtos'

type Aba = 'compras'

const ABAS: { id: Aba; rotulo: string }[] = [{ id: 'compras', rotulo: 'Compras' }]

export default function Lucro() {
  const produtos = useProdutos()
  const categorias = useCategorias()
  const [aba, setAba] = useState<Aba>('compras')

  return (
    <div className="pb-6">
      <Cabecalho titulo="Lucro e Economia" />
      <div className="grid max-w-5xl gap-4 px-4 md:px-6">
        <div className="flex gap-2 overflow-x-auto" role="tablist">
          {ABAS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={aba === a.id}
              onClick={() => setAba(a.id)}
              className={`min-h-12 shrink-0 rounded-xl px-5 text-base font-bold ${
                aba === a.id ? 'bg-destaque text-destaque-texto' : 'border border-borda bg-superficie'
              }`}
            >
              {a.rotulo}
            </button>
          ))}
        </div>

        {aba === 'compras' && <ListaCompras produtos={produtos} categorias={categorias} />}
      </div>
    </div>
  )
}
