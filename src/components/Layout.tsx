import type { ReactNode } from 'react'
import { Calculator, ClipboardList, Package, Settings, TrendingUp } from 'lucide-react'
import type { Rota } from '../hooks/useRota'
import { useSincronizacao } from '../nuvem/sincronizador'
import { descreverSinc } from './SecaoConta'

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
  children: ReactNode
}

/**
 * Navegação flutuante em vidro sobre o conteúdo: barra lateral no tablet/computador
 * e barra de abas em cápsula no celular. O conteúdo rola por baixo dela.
 */
export function Layout({ rota, navegar, children }: Props) {
  const sinc = useSincronizacao()
  const status = descreverSinc(sinc)
  const atencao = sinc.fase === 'offline' || sinc.fase === 'erro'
  return (
    <div className="layout-raiz flex h-full flex-col md:flex-row">
      {/* Barra lateral (tablet/computador) */}
      <nav
        aria-label="Seções"
        className="vidro z-30 m-3 mr-0 hidden w-24 shrink-0 flex-col items-stretch gap-1 rounded-[26px] p-2 md:flex"
      >
        <div className="mb-2 flex h-14 items-center justify-center">
          <img src="/icone.svg" alt="" className="h-10 w-10" />
        </div>
        {ITENS.map(({ rota: r, rotulo, Icone }) => (
          <BotaoNav key={r} ativo={rota === r} onClick={() => navegar(r)} rotulo={rotulo}>
            <Icone size={24} strokeWidth={rota === r ? 2.4 : 2} />
          </BotaoNav>
        ))}
        <button
          type="button"
          onClick={() => navegar('configuracoes')}
          title={status.texto}
          aria-label={status.texto}
          className={`mt-auto flex min-h-11 items-center justify-center rounded-2xl ${status.cor} hover:bg-preenchimento`}
        >
          <status.Icone size={20} className={sinc.fase === 'sincronizando' ? 'motion-safe:animate-spin' : ''} />
        </button>
      </nav>

      <main className="min-h-0 flex-1 overflow-y-auto pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>

      {/* Barra de abas (celular) */}
      <nav
        aria-label="Seções"
        className="vidro fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-5 gap-0.5 rounded-full p-1 md:hidden"
      >
        {ITENS.map(({ rota: r, rotulo, Icone }) => (
          <BotaoNav key={r} ativo={rota === r} onClick={() => navegar(r)} rotulo={rotulo} compacto>
            <Icone size={22} strokeWidth={rota === r ? 2.4 : 2} />
            {r === 'configuracoes' && atencao && (
              <span
                className="absolute top-2 right-[calc(50%-1rem)] h-2.5 w-2.5 rounded-full bg-alerta"
                aria-label={status.texto}
              />
            )}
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
  compacto,
  children,
}: {
  ativo: boolean
  onClick: () => void
  rotulo: string
  compacto?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={ativo ? 'page' : undefined}
      className={`relative flex flex-col items-center justify-center gap-0.5 font-medium transition-colors ${
        compacto ? 'min-h-14 rounded-full text-[11px]' : 'min-h-16 rounded-2xl text-xs'
      } ${ativo ? 'bg-preenchimento text-tinta' : 'text-suave hover:text-texto'}`}
    >
      {children}
      <span className="max-w-full truncate px-0.5">{rotulo}</span>
    </button>
  )
}
