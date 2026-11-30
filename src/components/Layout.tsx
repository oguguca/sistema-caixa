import type { ReactNode } from 'react'
import { Calculator, ClipboardList, Moon, Package, Settings, Sun, TrendingUp } from 'lucide-react'
import type { Rota } from '../hooks/useRota'

const ITENS: { rota: Rota; rotulo: string; Icone: typeof Calculator }[] = [
  { rota: 'caixa', rotulo: 'Caixa', Icone: Calculator },
  { rota: 'produtos', rotulo: 'Produtos', Icone: Package },
  { rota: 'lucro', rotulo: 'Lucro', Icone: TrendingUp },
  { rota: 'fechamento', rotulo: 'Fechamento', Icone: ClipboardList },
  { rota: 'configuracoes', rotulo: 'Ajustes', Icone: Settings },
]

interface Props {
  rota: Rota
  navegar: (rota: Rota) => void
  tema: 'escuro' | 'claro'
  alternarTema: () => void
  children: ReactNode
}

export function Layout({ rota, navegar, tema, alternarTema, children }: Props) {
  return (
    <div className="layout-raiz flex h-full flex-col md:flex-row">
      {/* Barra lateral (tablet/desktop) */}
      <nav className="hidden w-24 shrink-0 flex-col items-stretch gap-1 border-r border-borda bg-superficie p-2 md:flex">
        <div className="mb-3 flex h-14 items-center justify-center">
          <img src="/icone.svg" alt="" className="h-10 w-10" />
        </div>
        {ITENS.map(({ rota: r, rotulo, Icone }) => (
          <BotaoNav key={r} ativo={rota === r} onClick={() => navegar(r)} rotulo={rotulo}>
            <Icone size={26} />
          </BotaoNav>
        ))}
        <div className="mt-auto">
          <BotaoNav ativo={false} onClick={alternarTema} rotulo={tema === 'escuro' ? 'Claro' : 'Escuro'}>
            {tema === 'escuro' ? <Sun size={24} /> : <Moon size={24} />}
          </BotaoNav>
        </div>
      </nav>

      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>

      {/* Barra inferior (celular) */}
      <nav className="grid shrink-0 grid-cols-5 border-t border-borda bg-superficie pb-[env(safe-area-inset-bottom)] md:hidden">
        {ITENS.map(({ rota: r, rotulo, Icone }) => (
          <BotaoNav key={r} ativo={rota === r} onClick={() => navegar(r)} rotulo={rotulo}>
            <Icone size={24} />
          </BotaoNav>
        ))}
      </nav>
    </div>
  )
}

function BotaoNav({
  ativo,
  onClick,
  rotulo,
  children,
}: {
  ativo: boolean
  onClick: () => void
  rotulo: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={ativo ? 'page' : undefined}
      className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-xs font-semibold transition-colors ${
        ativo ? 'bg-destaque text-destaque-texto' : 'text-suave hover:bg-superficie-2 hover:text-texto'
      }`}
    >
      {children}
      <span>{rotulo}</span>
    </button>
  )
}
