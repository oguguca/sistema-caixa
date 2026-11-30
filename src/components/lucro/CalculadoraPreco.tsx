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
  baixa: 'border-red-600 bg-red-600/15 text-perigo',
  media: 'border-yellow-500 bg-yellow-500/15 text-alerta',
  boa: 'border-green-600 bg-green-600/15 text-sucesso',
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

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
      <div className="grid content-start gap-4">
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
            <p className="num text-sm text-suave">
              No cadastro: preço {formatarMoeda(produto.preco)}, custo {formatarMoeda(produto.custo)}, margem{' '}
              {formatarPercentual(calcMargem(produto.preco, produto.custo))}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Custo por unidade">
              <CampoMoeda valor={custo} aoMudar={setCusto} />
            </Rotulo>
            <Rotulo texto="Taxa da maquininha">
              <CampoNumero valor={taxa} aoMudar={(v) => setTaxa(Math.min(Math.max(v, 0), 50))} sufixo="%" />
            </Rotulo>
          </div>
        </Secao>

        <Secao titulo="Preço e lucro">
          <div className="grid gap-3 sm:grid-cols-3">
            <Rotulo texto="Preço de venda">
              <CampoMoeda valor={preco} aoMudar={setPreco} className="text-2xl font-bold" />
            </Rotulo>
            <Rotulo texto="Margem (sobre o preço)">
              <CampoNumero valor={Number.isFinite(margem) ? Number(margem.toFixed(1)) : 0} aoMudar={definirMargem} sufixo="%" casas={1} />
            </Rotulo>
            <Rotulo texto="Markup (sobre o custo)">
              <CampoNumero valor={Number.isFinite(markup) ? Number(markup.toFixed(1)) : 0} aoMudar={definirMarkup} sufixo="%" casas={1} />
            </Rotulo>
          </div>

          <label className="grid gap-2">
            <span className="flex justify-between text-sm font-semibold text-suave">
              <span>Ajuste rápido da margem</span>
              <span className="num">{formatarPercentual(margem)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={80}
              step={0.5}
              value={Number.isFinite(margem) ? Math.min(Math.max(margem, 0), 80) : 0}
              onChange={(e) => definirMargem(Number(e.target.value))}
              disabled={custo <= 0}
              className="h-10 w-full accent-amber-500"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <Botao tamanho="sm" onClick={() => definirMargem(config.margemPadrao)} disabled={custo <= 0}>
              Margem padrão ({formatarPercentual(config.margemPadrao)})
            </Botao>
            {precosArredondados(preco).map((p) => (
              <Botao key={p} tamanho="sm" variante={p === preco ? 'primario' : 'secundario'} onClick={() => setPreco(p)}>
                <span className="num">
                  {formatarMoeda(p)} <span className="opacity-70">({formatarPercentual(calcMargem(p, custo, taxa))})</span>
                </span>
              </Botao>
            ))}
          </div>
        </Secao>
      </div>

      <div className="grid content-start gap-4">
        <div className={`grid gap-1 rounded-2xl border-2 p-4 ${CORES[nivel]}`} aria-live="polite">
          <span className="text-sm font-bold uppercase">{ROTULOS[nivel]}</span>
          <span className="num text-5xl font-black">{formatarPercentual(margem)}</span>
          <span className="text-sm">de margem sobre o preço de venda</span>
        </div>

        <Secao titulo="Resultado">
          <dl className="num grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
            <dt className="text-suave">Preço</dt>
            <dd className="text-right font-bold">{formatarMoeda(preco)}</dd>
            <dt className="text-suave">Custo</dt>
            <dd className="text-right">− {formatarMoeda(custo)}</dd>
            {taxa > 0 && (
              <>
                <dt className="text-suave">Maquininha ({formatarPercentual(taxa)})</dt>
                <dd className="text-right">− {formatarMoeda(preco - custo - lucro)}</dd>
              </>
            )}
            <dt className="border-t border-borda pt-2 font-bold">Lucro por unidade</dt>
            <dd className={`border-t border-borda pt-2 text-right text-xl font-black ${lucro < 0 ? 'text-perigo' : ''}`}>
              {formatarMoeda(lucro)}
            </dd>
            <dt className="text-suave">Markup</dt>
            <dd className="text-right">{formatarPercentual(markup)}</dd>
          </dl>
          <div className="grid grid-cols-[1fr_7rem] items-end gap-3">
            <span className="text-suave">Unidades do lote</span>
            <CampoNumero valor={unidades} aoMudar={(v) => setUnidades(Math.max(0, Math.round(v)))} casas={0} aria-label="Unidades do lote" />
          </div>
          <div className="flex items-end justify-between">
            <span className="font-bold">Lucro do lote</span>
            <span className={`num text-2xl font-black ${lucro < 0 ? 'text-perigo' : 'text-sucesso'}`}>
              {formatarMoeda(lucro * unidades)}
            </span>
          </div>
        </Secao>

        {produto && (
          <Botao variante="primario" tamanho="lg" onClick={aplicar} disabled={aplicado || preco <= 0}>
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
