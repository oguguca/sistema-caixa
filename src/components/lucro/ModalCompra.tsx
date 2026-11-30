import { useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { salvarCompra } from '../../db/compras'
import type { Categoria, Compra, Produto } from '../../db/tipos'
import { deInputData, paraInputData } from '../../utils/data'
import { formatarMoeda } from '../../utils/dinheiro'
import { custoTotalCompra, custoUnitario, totalUnidades } from '../../utils/precificacao'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { CampoMoeda, CampoNumero, CampoTexto, classeCampo, Rotulo } from '../Campo'
import { Modal } from '../Modal'
import { SeletorProduto } from '../SeletorProduto'

const EMBALAGENS = [
  { rotulo: 'Avulso', unidades: 1 },
  { rotulo: 'Pack 6', unidades: 6 },
  { rotulo: 'Fardo 12', unidades: 12 },
  { rotulo: 'Fardo 15', unidades: 15 },
  { rotulo: 'Caixa 24', unidades: 24 },
]

interface Props {
  produtos: Produto[]
  categorias: Categoria[]
  produtoInicial?: number
  aoFechar: () => void
  /** Chamado após salvar; usado para abrir a precificação com a compra. */
  aoSalvar?: (compra: Compra) => void
}

export function ModalCompra({ produtos, categorias, produtoInicial, aoFechar, aoSalvar }: Props) {
  const avisar = useAvisar()
  const [produtoId, setProdutoId] = useState<number | ''>(produtoInicial ?? '')
  const [data, setData] = useState(paraInputData(Date.now()))
  const [fornecedor, setFornecedor] = useState('')
  const [quantidadeEmbalagens, setQuantidadeEmbalagens] = useState(1)
  const [unidadesPorEmbalagem, setUnidadesPorEmbalagem] = useState(12)
  const [valorPago, setValorPago] = useState(0)
  const [frete, setFrete] = useState(0)
  const [gelo, setGelo] = useState(0)
  const [embalagem, setEmbalagem] = useState(0)
  const [taxaMaquininha, setTaxaMaquininha] = useState(0)
  const [atualizarCusto, setAtualizarCusto] = useState(true)
  const [erro, setErro] = useState('')

  const produto = produtos.find((p) => p.id === produtoId)
  const dados = { quantidadeEmbalagens, unidadesPorEmbalagem, valorPago, frete, gelo, embalagem }
  const unidades = totalUnidades(dados)
  const unitario = custoUnitario(dados)
  const variacao = produto && unitario > 0 ? unitario - produto.custo : 0

  const salvar = async (precificar: boolean) => {
    setErro('')
    if (produtoId === '') return setErro('Escolha o produto.')
    try {
      const compra = await salvarCompra(
        {
          produtoId,
          fornecedor,
          data: deInputData(data) + (new Date().getHours() * 60 + new Date().getMinutes()) * 60000,
          ...dados,
          taxaMaquininha,
        },
        atualizarCusto,
      )
      avisar('Compra lançada')
      aoFechar()
      if (precificar) aoSalvar?.(compra)
    } catch (falha) {
      setErro((falha as Error).message)
    }
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Lançar compra"
      largura="max-w-2xl"
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          {aoSalvar && <Botao onClick={() => salvar(true)}>Salvar e precificar</Botao>}
          <Botao variante="primario" type="submit" form="form-compra">
            Salvar
          </Botao>
        </>
      }
    >
      <form
        id="form-compra"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          salvar(false)
        }}
      >
        <Rotulo texto="Produto">
          <SeletorProduto produtos={produtos} categorias={categorias} valor={produtoId} aoMudar={setProdutoId} />
        </Rotulo>

        <div className="grid gap-3 sm:grid-cols-2">
          <Rotulo texto="Data">
            <input type="date" value={data} onChange={(e) => e.target.value && setData(e.target.value)} className={classeCampo} />
          </Rotulo>
          <Rotulo texto="Fornecedor (opcional)">
            <CampoTexto value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} placeholder="Ex.: Distribuidora X" />
          </Rotulo>
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-semibold text-suave">Como veio</legend>
          <div className="flex flex-wrap gap-2">
            {EMBALAGENS.map((e) => (
              <Botao
                key={e.unidades}
                tamanho="sm"
                variante={unidadesPorEmbalagem === e.unidades ? 'primario' : 'secundario'}
                onClick={() => setUnidadesPorEmbalagem(e.unidades)}
              >
                {e.rotulo}
              </Botao>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Quantas embalagens">
              <CampoNumero valor={quantidadeEmbalagens} aoMudar={(v) => setQuantidadeEmbalagens(Math.max(0, Math.round(v)))} casas={0} />
            </Rotulo>
            <Rotulo texto="Unidades em cada">
              <CampoNumero valor={unidadesPorEmbalagem} aoMudar={(v) => setUnidadesPorEmbalagem(Math.max(0, Math.round(v)))} casas={0} />
            </Rotulo>
          </div>
        </fieldset>

        <Rotulo texto="Valor pago (total da nota)">
          <CampoMoeda valor={valorPago} aoMudar={setValorPago} className="text-2xl font-bold" />
        </Rotulo>

        <details className="rounded-xl border border-borda p-3">
          <summary className="cursor-pointer font-semibold">Custos extras (frete, gelo, embalagem, maquininha)</summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Rotulo texto="Frete">
              <CampoMoeda valor={frete} aoMudar={setFrete} />
            </Rotulo>
            <Rotulo texto="Gelo">
              <CampoMoeda valor={gelo} aoMudar={setGelo} />
            </Rotulo>
            <Rotulo texto="Embalagem">
              <CampoMoeda valor={embalagem} aoMudar={setEmbalagem} />
            </Rotulo>
            <Rotulo texto="Taxa da maquininha" dica="Cobrada sobre a venda; usada na precificação.">
              <CampoNumero valor={taxaMaquininha} aoMudar={(v) => setTaxaMaquininha(Math.min(Math.max(v, 0), 50))} sufixo="%" />
            </Rotulo>
          </div>
        </details>

        <div className="grid gap-1 rounded-2xl bg-fundo p-4">
          <div className="num flex justify-between text-suave">
            <span>
              {unidades} unidade(s) · custo total {formatarMoeda(custoTotalCompra(dados))}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <span className="text-lg font-semibold">Custo por unidade</span>
            <span className="num text-4xl font-black text-destaque">{formatarMoeda(unitario)}</span>
          </div>
          {produto && unitario > 0 && variacao !== 0 && (
            <p className={`num flex items-center justify-end gap-1 text-sm font-semibold ${variacao > 0 ? 'text-perigo' : 'text-sucesso'}`}>
              {variacao > 0 ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
              {formatarMoeda(Math.abs(variacao))} em relação ao custo atual ({formatarMoeda(produto.custo)})
            </p>
          )}
        </div>

        {produto && (
          <label className="flex min-h-12 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={atualizarCusto}
              onChange={(e) => setAtualizarCusto(e.target.checked)}
              className="h-6 w-6 accent-amber-500"
            />
            Atualizar o custo de "{produto.nome}" no cadastro
          </label>
        )}

        {erro && <p className="rounded-xl bg-red-600/15 px-3 py-2 font-semibold text-perigo">{erro}</p>}
      </form>
    </Modal>
  )
}
