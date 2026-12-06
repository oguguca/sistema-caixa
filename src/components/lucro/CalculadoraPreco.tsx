import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useConfig } from '../../db/config'
import { db } from '../../db/banco'
import type { Categoria, Produto } from '../../db/tipos'
import { formatarMoeda, formatarPercentual } from '../../utils/dinheiro'
import {
  classificarMargem,
  lucroUnitario,
  margem as calcMargem,
  markup as calcMarkup,
  precoParaMargem,
  precoParaMarkup,
  precosArredondados,
  type NivelMargem,
} from '../../utils/precificacao'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { CampoMoeda, CampoNumero, Rotulo } from '../Campo'
import { Secao } from '../Secao'
import { SeletorProduto } from '../SeletorProduto'

export interface EntradaCalculadora {
  produtoId: number
  custo: number
  taxa: number
  unidades: number
}

interface Props {
  produtos: Produto[]
  categorias: Categoria[]
  inicial?: EntradaCalculadora
}

const CORES: Record<NivelMargem, string> = {
  baixa: 'border-perigo bg-perigo/15 text-perigo',
  media: 'border-yellow-500 bg-yellow-500/15 text-alerta',
  boa: 'border-sucesso bg-sucesso/15 text-sucesso',
}

const ROTULOS: Record<NivelMargem, string> = {
  baixa: 'Margem baixa',
  media: 'Margem razoável',
  boa: 'Margem boa',
}

export function CalculadoraPreco({ produtos, categorias, inicial }: Props) {
  const config = useConfig()
  const avisar = useAvisar()
  const produtoInicial = produtos.find((p) => p.id === inicial?.produtoId)

  const [produtoId, setProdutoId] = useState<number | ''>(inicial?.produtoId ?? '')
  const [custo, setCusto] = useState(inicial?.custo ?? produtoInicial?.custo ?? 0)
  const [taxa, setTaxa] = useState(inicial?.taxa ?? 0)
  const [unidades, setUnidades] = useState(inicial?.unidades ?? 1)
  const [preco, setPreco] = useState(
    () => (inicial ? precoParaMargem(inicial.custo, config.margemPadrao, inicial.taxa) : produtoInicial?.preco) ?? 0,
  )

  const produto = produtos.find((p) => p.id === produtoId)
  const margem = calcMargem(preco, custo, taxa)
  const markup = calcMarkup(preco, custo, taxa)
  const lucro = lucroUnitario(preco, custo, taxa)
  const nivel = classificarMargem(margem, config.margemBaixa, config.margemMedia)

  const escolherProduto = (id: number | '') => {
    setProdutoId(id)
    const p = produtos.find((x) => x.id === id)
    if (p) {
      setCusto(p.custo)
      setPreco(p.preco)
    }
  }

  const definirMargem = (m: number) => {
    const novo = precoParaMargem(custo, m, taxa)
    if (novo !== null) setPreco(novo)
  }

  const definirMarkup = (m: number) => {
    const novo = precoParaMarkup(custo, m, taxa)
    if (novo !== null) setPreco(novo)
  }

  const aplicar = async () => {
    if (!produto?.id) return
    await db.produtos.update(produto.id, { preco, custo })
    avisar(`Preço de ${produto.nome} agora é ${formatarMoeda(preco)}`)
  }

  const aplicado = produto && produto.preco === preco && produto.custo === custo
  // Sem custo ou sem preço a margem não diz nada: o cartão fica neutro em vez de alertar.
  const temDados = custo > 0 && preco > 0
  const sugestoes = temDados ? precosArredondados(preco) : []

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] 2xl:grid-cols-[minmax(0,1fr)_28rem]">
      <div className="grid gap-5">
        <Secao titulo="Produto e custo">
          <SeletorProduto
            produtos={produtos}
            categorias={categorias}
            valor={produtoId}
            aoMudar={escolherProduto}
            vazio="Escolha um produto (ou só calcule)"
            aria-label="Produto"
          />
          {produto && (
            <p className="num rounded-xl bg-superficie-2 px-3 py-2 text-sm text-suave">
              No cadastro: preço {formatarMoeda(produto.preco)} · custo {formatarMoeda(produto.custo)} · margem{' '}
              {formatarPercentual(calcMargem(produto.preco, produto.custo))}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Rotulo texto="Custo por unidade">
              <CampoMoeda valor={custo} aoMudar={setCusto} />
            </Rotulo>
            <Rotulo texto="Taxa da maquininha">
              <CampoNumero valor={taxa} aoMudar={(v) => setTaxa(Math.min(Math.max(v, 0), 50))} sufixo="%" />
            </Rotulo>
          </div>
        </Secao>

        <Secao titulo="Preço e lucro">
          <div className="grid gap-4 sm:grid-cols-3">
            <Rotulo texto="Preço de venda">
              <CampoMoeda valor={preco} aoMudar={setPreco} className="font-bold" />
            </Rotulo>
            <Rotulo texto="Margem (sobre o preço)">
              <CampoNumero
                valor={Number.isFinite(margem) ? Number(margem.toFixed(1)) : 0}
                aoMudar={definirMargem}
                sufixo="%"
                casas={1}
              />
            </Rotulo>
            <Rotulo texto="Markup (sobre o custo)">
              <CampoNumero
                valor={Number.isFinite(markup) ? Number(markup.toFixed(1)) : 0}
                aoMudar={definirMarkup}
                sufixo="%"
                casas={1}
              />
            </Rotulo>
          </div>

          <label className={`grid gap-2 rounded-2xl bg-superficie-2 p-4 ${custo <= 0 ? 'opacity-60' : ''}`}>
            <span className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-suave">Ajuste rápido da margem</span>
              <span className="num text-lg font-bold">{temDados ? formatarPercentual(margem) : '—'}</span>
            </span>
            <input
              type="range"
              min={0}
              max={80}
              step={0.5}
              value={Number.isFinite(margem) ? Math.min(Math.max(margem, 0), 80) : 0}
              onChange={(e) => definirMargem(Number(e.target.value))}
              disabled={custo <= 0}
              className="h-8 w-full accent-amber-500"
            />
            <span className="num flex justify-between text-xs text-suave" aria-hidden>
              <span>0%</span>
              <span>40%</span>
              <span>80%</span>
            </span>
            {custo <= 0 && <span className="text-sm text-suave">Informe o custo para usar o ajuste.</span>}
          </label>

          <div className="grid gap-2">
            <span className="px-1 text-sm font-medium text-suave">Sugestões de preço</span>
            <div className="flex flex-wrap gap-2">
              <Botao tamanho="sm" onClick={() => definirMargem(config.margemPadrao)} disabled={custo <= 0}>
                Margem padrão ({formatarPercentual(config.margemPadrao)})
              </Botao>
              {sugestoes.map((p) => (
                <Botao
                  key={p}
                  tamanho="sm"
                  variante={p === preco ? 'primario' : 'secundario'}
                  onClick={() => setPreco(p)}
                >
                  <span className="num">
                    {formatarMoeda(p)}{' '}
                    <span className="opacity-70">({formatarPercentual(calcMargem(p, custo, taxa))})</span>
                  </span>
                </Botao>
              ))}
            </div>
          </div>
        </Secao>
      </div>

      <div className="grid gap-5 lg:sticky lg:top-6">
        <div
          className={`grid gap-1 rounded-[22px] border-2 p-5 ${
            temDados ? CORES[nivel] : 'border-transparent bg-superficie text-suave'
          }`}
          aria-live="polite"
        >
          <span className="text-sm font-bold tracking-wide uppercase">{temDados ? ROTULOS[nivel] : 'Margem'}</span>
          <span className="num text-5xl leading-tight font-black">{temDados ? formatarPercentual(margem) : '—'}</span>
          <span className="text-sm">
            {temDados ? 'de margem sobre o preço de venda' : 'Informe o custo e o preço de venda para ver a margem.'}
          </span>
        </div>

        <Secao titulo="Resultado">
          <dl className="num grid">
            <Linha rotulo="Preço" valor={formatarMoeda(preco)} forte />
            <Linha rotulo="Custo" valor={`− ${formatarMoeda(custo)}`} />
            {taxa > 0 && (
              <Linha
                rotulo={`Maquininha (${formatarPercentual(taxa)})`}
                valor={`− ${formatarMoeda(preco - custo - lucro)}`}
              />
            )}
            <div className="flex items-center justify-between gap-4 border-t border-borda py-3">
              <dt className="font-bold">Lucro por unidade</dt>
              <dd className={`text-2xl font-black ${lucro < 0 ? 'text-perigo' : ''}`}>{formatarMoeda(lucro)}</dd>
            </div>
            <Linha rotulo="Markup" valor={temDados ? formatarPercentual(markup) : '—'} />
          </dl>

          <div className="grid gap-3 rounded-2xl bg-superficie-2 p-4">
            <label className="flex items-center justify-between gap-4">
              <span className="whitespace-nowrap text-suave">Unidades do lote</span>
              <div className="w-24 shrink-0">
                <CampoNumero valor={unidades} aoMudar={(v) => setUnidades(Math.max(0, Math.round(v)))} casas={0} />
              </div>
            </label>
            <div className="flex items-center justify-between gap-4">
              <span className="font-bold">Lucro do lote</span>
              <span className={`num text-2xl font-black ${lucro < 0 ? 'text-perigo' : 'text-sucesso'}`}>
                {formatarMoeda(lucro * unidades)}
              </span>
            </div>
          </div>
        </Secao>

        {produto && (
          <Botao
            variante="primario"
            tamanho="lg"
            className="w-full"
            onClick={aplicar}
            disabled={aplicado || preco <= 0}
          >
            {aplicado ? (
              <>
                <CheckCircle2 size={22} /> Preço aplicado
              </>
            ) : (
              `Aplicar ${formatarMoeda(preco)} em ${produto.nome}`
            )}
          </Botao>
        )}
      </div>
    </div>
  )
}

/** Linha do resultado: rótulo à esquerda, valor alinhado à direita, separadas por uma linha fina. */
function Linha({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-borda py-2.5 first:border-t-0 first:pt-0">
      <dt className="text-suave">{rotulo}</dt>
      <dd className={forte ? 'font-bold' : ''}>{valor}</dd>
    </div>
  )
}
