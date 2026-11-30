import { useState } from 'react'
import { Cabecalho } from '../components/Cabecalho'
import { CalculadoraPreco, type EntradaCalculadora } from '../components/lucro/CalculadoraPreco'
import { ListaCompras } from '../components/lucro/ListaCompras'
import { RelatorioLucro } from '../components/lucro/RelatorioLucro'
import { useCategorias, useProdutos } from '../db/produtos'
import type { Compra } from '../db/tipos'
import { totalUnidades } from '../utils/precificacao'

type Aba = 'precificacao' | 'compras' | 'relatorio'

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'precificacao', rotulo: 'Precificação' },
  { id: 'compras', rotulo: 'Compras' },
  { id: 'relatorio', rotulo: 'Lucro bruto' },
]

export default function Lucro() {
  const produtos = useProdutos()
  const categorias = useCategorias()
  const [aba, setAba] = useState<Aba>('precificacao')
  const [entrada, setEntrada] = useState<{ chave: number; dados?: EntradaCalculadora }>({ chave: 0 })

  const precificar = (compra: Compra) => {
    setEntrada({
      chave: Date.now(),
      dados: {
        produtoId: compra.produtoId,
        custo: compra.custoUnitario,
        taxa: compra.taxaMaquininha,
        unidades: totalUnidades(compra),
      },
    })
    setAba('precificacao')
  }

  return (
    <div className="pb-6">
      <Cabecalho titulo="Lucro e Economia" />
      <div className="grid max-w-6xl gap-4 px-4 md:px-6">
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

        {aba === 'precificacao' && (
          <CalculadoraPreco key={entrada.chave} produtos={produtos} categorias={categorias} inicial={entrada.dados} />
        )}
        {aba === 'compras' && <ListaCompras produtos={produtos} categorias={categorias} aoPrecificar={precificar} />}
        {aba === 'relatorio' && <RelatorioLucro />}
      </div>
    </div>
  )
}
