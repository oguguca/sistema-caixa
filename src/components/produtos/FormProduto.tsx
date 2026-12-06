import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { criarCategoria, excluirProduto, salvarProduto, useProdutos } from '../../db/produtos'
import { corDoProduto } from '../../utils/cores'
import { normalizar } from '../../utils/texto'
import type { Categoria, Produto } from '../../db/tipos'
import { Botao } from '../Botao'
import { CampoMoeda, CampoTexto, classeCampo, Rotulo } from '../Campo'
import { useAvisar } from '../Avisos'
import { useConfirmar } from '../Confirmacao'
import { Modal } from '../Modal'
import { SeletorCor } from '../SeletorCor'
import { CampoFoto } from './CampoFoto'

interface Props {
  /** Produto a editar, ou null para cadastrar um novo. */
  produto: Produto | null
  categorias: Categoria[]
  categoriaInicial?: number
  aoFechar: () => void
}

export function FormProduto({ produto, categorias, categoriaInicial, aoFechar }: Props) {
  const avisar = useAvisar()
  const confirmar = useConfirmar()
  const [nome, setNome] = useState(produto?.nome ?? '')
  const [categoriaId, setCategoriaId] = useState<number | ''>(
    produto?.categoriaId ?? categoriaInicial ?? categorias[0]?.id ?? '',
  )
  const [novaCategoria, setNovaCategoria] = useState<string | null>(categorias.length === 0 ? '' : null)
  const [grupo, setGrupo] = useState(produto?.grupo ?? '')
  const [preco, setPreco] = useState(produto?.preco ?? 0)
  const [custo, setCusto] = useState(produto?.custo ?? 0)
  const [codigo, setCodigo] = useState(produto?.codigo ?? '')
  const [cor, setCor] = useState<string | undefined>(produto?.cor)
  const [foto, setFoto] = useState<string | undefined>(produto?.foto)
  const [ativo, setAtivo] = useState(produto?.ativo ?? true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Grupos já usados na categoria escolhida, para escolher com um toque.
  const todos = useProdutos()
  const gruposExistentes = [
    ...new Map(
      todos
        .filter((p) => p.categoriaId === categoriaId && p.grupo)
        .map((p) => [normalizar(p.grupo!), p.grupo!] as const),
    ).values(),
  ].sort((a, b) => a.localeCompare(b))

  const salvar = async (e: FormEvent) => {
    e.preventDefault()
    setErro('')
    if (!nome.trim()) return setErro('Informe o nome do produto.')
    if (novaCategoria !== null ? !novaCategoria.trim() : categoriaId === '') return setErro('Escolha a categoria.')
    if (preco <= 0) return setErro('Informe o preço de venda.')

    setSalvando(true)
    try {
      const idCategoria = novaCategoria !== null ? await criarCategoria(novaCategoria) : (categoriaId as number)
      await salvarProduto({
        ...(produto ?? { criadoEm: Date.now() }),
        nome,
        categoriaId: idCategoria,
        grupo,
        preco,
        custo,
        codigo,
        cor,
        foto,
        ativo,
      })
      avisar(produto ? 'Produto atualizado' : 'Produto cadastrado')
      aoFechar()
    } catch (falha) {
      setErro((falha as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  const excluir = async () => {
    if (!produto?.id) return
    const ok = await confirmar({
      titulo: 'Excluir produto?',
      mensagem: (
        <>
          <p>
            <strong>{produto.nome}</strong> será removido do cadastro. Vendas já feitas não são afetadas.
          </p>
          <p className="mt-2 text-base text-suave">Dica: se só quer tirar do caixa, desmarque "Ativo".</p>
        </>
      ),
      confirmar: 'Excluir',
      perigo: true,
    })
    if (!ok) return
    await excluirProduto(produto.id)
    avisar('Produto excluído')
    aoFechar()
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={produto ? 'Editar produto' : 'Novo produto'}
      rodape={
        <>
          {produto && (
            <Botao variante="fantasma" className="mr-auto text-perigo" onClick={excluir}>
              <Trash2 size={20} /> Excluir
            </Botao>
          )}
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" type="submit" form="form-produto" disabled={salvando}>
            Salvar
          </Botao>
        </>
      }
    >
      <form id="form-produto" onSubmit={salvar} className="grid gap-4">
        <Rotulo texto="Nome">
          <CampoTexto value={nome} onChange={(e) => setNome(e.target.value)} autoFocus placeholder="Ex.: Cerveja lata 350ml" />
        </Rotulo>

        <div className="flex flex-col gap-1.5">
          <span className="px-1 text-sm font-medium text-suave">Foto (opcional)</span>
          <CampoFoto
            valor={foto}
            aoMudar={setFoto}
            cor={corDoProduto(cor, categorias.find((c) => c.id === categoriaId)?.cor)}
            aoErro={setErro}
          />
        </div>

        <Rotulo texto="Categoria">
          {novaCategoria !== null ? (
            <div className="flex gap-2">
              <CampoTexto
                value={novaCategoria}
                onChange={(e) => setNovaCategoria(e.target.value)}
                placeholder="Nome da nova categoria"
              />
              {categorias.length > 0 && <Botao onClick={() => setNovaCategoria(null)}>Escolher</Botao>}
            </div>
          ) : (
            <div className="flex gap-2">
              <select
                value={categoriaId}
                onChange={(e) => setCategoriaId(Number(e.target.value))}
                className={classeCampo}
              >
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
              <Botao onClick={() => setNovaCategoria('')} aria-label="Nova categoria" title="Nova categoria">
                <Plus size={20} /> Nova
              </Botao>
            </div>
          )}
        </Rotulo>

        <Rotulo texto="Grupo dentro da categoria (opcional)" dica="Separa no caixa. Ex.: Lata, Long neck, 600ml, Litrão, 2 litros.">
          <CampoTexto value={grupo} onChange={(e) => setGrupo(e.target.value)} placeholder="Ex.: Long neck" />
        </Rotulo>
        {gruposExistentes.length > 0 && (
          <div className="-mt-2 flex flex-wrap gap-2">
            {gruposExistentes.map((g) => (
              <Botao
                key={g}
                tamanho="sm"
                variante={normalizar(g) === normalizar(grupo) ? 'primario' : 'secundario'}
                onClick={() => setGrupo(normalizar(g) === normalizar(grupo) ? '' : g)}
              >
                {g}
              </Botao>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Rotulo texto="Preço de venda">
            <CampoMoeda valor={preco} aoMudar={setPreco} />
          </Rotulo>
          <Rotulo texto="Custo" dica="Quanto você paga por unidade.">
            <CampoMoeda valor={custo} aoMudar={setCusto} />
          </Rotulo>
        </div>

        <Rotulo texto="Código / atalho (opcional)" dica="Para achar rápido na busca do caixa.">
          <CampoTexto value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: 101" />
        </Rotulo>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-suave">Cor do botão</span>
          <SeletorCor valor={cor} aoMudar={setCor} rotuloSemCor="Da categoria" />
        </div>

        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-lg">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} className="h-6 w-6 accent-amber-500" />
          Ativo (aparece no caixa)
        </label>

        {erro && <p className="rounded-xl bg-perigo/15 px-3 py-2 font-semibold text-perigo">{erro}</p>}
      </form>
    </Modal>
  )
}
