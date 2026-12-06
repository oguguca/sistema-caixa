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

/** Selo do nível da margem: cor e texto juntos, para não depender só da cor. */
const CORES: Record<NivelMargem, string> = {
  baixa: 'bg-perigo/15 text-perigo',
  media: 'bg-alerta/15 text-alerta',
  boa: 'bg-sucesso/15 text-sucesso',
}

const COR_TEXTO: Record<NivelMargem, string> = {
  baixa: 'text-perigo',
  media: 'text-alerta',
  boa: 'text-sucesso',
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
  // Sem custo ou sem preço a margem não diz nada: o resultado fica neutro em vez de alertar.
  const temDados = custo > 0 && preco > 0
  const sugestoes = temDados ? precosArredondados(preco) : []

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Entradas à esquerda, na mesma grade de 3 colunas nos dois cartões. */}
      <div className="grid content-start gap-5 lg:col-span-2">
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
            <p className="num -mt-1 text-sm text-suave">
              No cadastro: preço {formatarMoeda(produto.preco)} · custo {formatarMoeda(produto.custo)} · margem{' '}
              {formatarPercentual(calcMargem(produto.preco, produto.custo))}
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-1">
              <Rotulo texto="Custo por unidade">
                <CampoMoeda valor={custo} aoMudar={setCusto} />
              </Rotulo>
            </div>
            <Rotulo texto="Taxa maquininha">
              <CampoNumero valor={taxa} aoMudar={(v) => setTaxa(Math.min(Math.max(v, 0), 50))} sufixo="%" />
            </Rotulo>
            <Rotulo texto="Unidades do lote">
              <CampoNumero valor={unidades} aoMudar={(v) => setUnidades(Math.max(0, Math.round(v)))} casas={0} />
            </Rotulo>
          </div>
        </Secao>

        <Secao titulo="Preço e lucro">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-1">
              <Rotulo texto="Preço de venda">
                <CampoMoeda valor={preco} aoMudar={setPreco} className="font-bold" />
              </Rotulo>
            </div>
            <Rotulo texto="Margem" dica="sobre o preço">
              <CampoNumero
                valor={Number.isFinite(margem) ? Number(margem.toFixed(1)) : 0}
                aoMudar={definirMargem}
                sufixo="%"
                casas={1}
              />
            </Rotulo>
            <Rotulo texto="Markup" dica="sobre o custo">
              <CampoNumero
                valor={Number.isFinite(markup) ? Number(markup.toFixed(1)) : 0}
                aoMudar={definirMarkup}
                sufixo="%"
                casas={1}
              />
            </Rotulo>
          </div>

          <label className="grid gap-1.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium text-suave">Ajuste rápido da margem</span>
              <span className="num font-semibold">{temDados ? formatarPercentual(margem) : '—'}</span>
            </span>
            <input
              type="range"
              min={0}
              max={80}
              step={0.5}
              value={Number.isFinite(margem) ? Math.min(Math.max(margem, 0), 80) : 0}
              onChange={(e) => definirMargem(Number(e.target.value))}
              disabled={custo <= 0}
              className="h-8 w-full accent-amber-500 disabled:opacity-40"
            />
            <span className="num flex justify-between text-xs text-suave" aria-hidden>
              <span>0%</span>
              <span>40%</span>
              <span>80%</span>
            </span>
          </label>

          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-suave">Sugestões de preço</span>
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
            {custo <= 0 && <span className="text-sm text-suave">Informe o custo para calcular as sugestões.</span>}
          </div>
        </Secao>
      </div>

      {/* Resultado à direita: só leitura, um cartão. */}
      <div className="flex flex-col gap-4">
        <Secao titulo="Resultado" className="flex-1 grid-rows-[auto_1fr_auto]">
          <div className="grid content-center gap-1 py-2" aria-live="polite">
            <span
              className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide uppercase ${
                temDados ? CORES[nivel] : 'bg-preenchimento text-suave'
              }`}
            >
              {temDados ? ROTULOS[nivel] : 'Margem'}
            </span>
            <span className={`num text-5xl leading-tight font-black ${temDados ? COR_TEXTO[nivel] : 'text-suave'}`}>
              {temDados ? formatarPercentual(margem) : '—'}
            </span>
            <span className="text-sm text-suave">
              {temDados ? 'de margem sobre o preço de venda' : 'Informe o custo e o preço de venda.'}
            </span>
          </div>

          <dl className="num grid border-t border-borda">
            <Linha rotulo="Preço" valor={formatarMoeda(preco)} />
            <Linha rotulo="Custo" valor={`− ${formatarMoeda(custo)}`} />
            {taxa > 0 && (
              <Linha
                rotulo={`Maquininha (${formatarPercentual(taxa)})`}
                valor={`− ${formatarMoeda(preco - custo - lucro)}`}
              />
            )}
            <Linha rotulo="Markup" valor={temDados ? formatarPercentual(markup) : '—'} />
            <Linha
              rotulo="Lucro por unidade"
              valor={formatarMoeda(lucro)}
              destaque
              classeValor={lucro < 0 ? 'text-perigo' : ''}
            />
            <Linha
              rotulo={`Lucro do lote (${unidades} un.)`}
              valor={formatarMoeda(lucro * unidades)}
              destaque
              classeValor={lucro < 0 ? 'text-perigo' : lucro > 0 ? 'text-sucesso' : ''}
            />
          </dl>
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

/** Linha do resultado: rótulo à esquerda, valor à direita, todas na mesma borda e separadas por linha fina. */
function Linha({
  rotulo,
  valor,
  destaque,
  classeValor = '',
}: {
  rotulo: string
  valor: string
  destaque?: boolean
  classeValor?: string
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 border-b border-borda last:border-b-0">
      <dt className={destaque ? 'font-semibold' : 'text-suave'}>{rotulo}</dt>
      <dd className={`${destaque ? 'text-xl font-black' : 'font-semibold'} ${classeValor}`}>{valor}</dd>
    </div>
  )
}
