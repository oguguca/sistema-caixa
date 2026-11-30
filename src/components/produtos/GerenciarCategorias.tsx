import { useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { atualizarCategoria, criarCategoria, excluirCategoria, moverCategoria } from '../../db/produtos'
import type { Categoria, Produto } from '../../db/tipos'
import { agruparProdutos } from '../../utils/agrupar'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { CampoTexto } from '../Campo'
import { useConfirmar } from '../Confirmacao'
import { Modal } from '../Modal'
import { SeletorCor } from '../SeletorCor'

interface Props {
  categorias: Categoria[]
  produtos: Produto[]
  aoFechar: () => void
}

export function GerenciarCategorias({ categorias, produtos, aoFechar }: Props) {
  const avisar = useAvisar()
  const confirmar = useConfirmar()
  const [nova, setNova] = useState('')

  const contagem = (id?: number) => produtos.filter((p) => p.categoriaId === id).length

  /** Grupos da categoria na ordem em que aparecem no caixa. */
  const gruposDe = (c: Categoria) =>
    agruparProdutos(
      produtos.filter((p) => p.categoriaId === c.id && p.grupo?.trim()),
      [c],
      false,
    ).map((s) => s.titulo)

  const moverGrupo = (c: Categoria, grupos: string[], i: number, direcao: -1 | 1) => {
    const j = i + direcao
    if (j < 0 || j >= grupos.length) return
    const nova = [...grupos]
    ;[nova[i], nova[j]] = [nova[j], nova[i]]
    atualizarCategoria(c.id!, { ordemGrupos: nova })
  }

  const adicionar = async () => {
    if (!nova.trim()) return
    await criarCategoria(nova)
    setNova('')
  }

  const excluir = async (categoria: Categoria) => {
    const ok = await confirmar({
      titulo: 'Excluir categoria?',
      mensagem: `A categoria "${categoria.nome}" será removida.`,
      confirmar: 'Excluir',
      perigo: true,
    })
    if (!ok) return
    try {
      await excluirCategoria(categoria.id!)
      avisar('Categoria excluída')
    } catch (falha) {
      avisar((falha as Error).message, 'erro')
    }
  }

  return (
    <Modal aberto aoFechar={aoFechar} titulo="Categorias" largura="max-w-2xl" rodape={<Botao onClick={aoFechar}>Pronto</Botao>}>
      <ul className="grid gap-3">
        {categorias.map((c, i) => (
          <li key={c.id} className="grid gap-2 rounded-xl border border-borda p-3">
            <div className="flex items-center gap-2">
              <div className="flex flex-col">
                <button
                  type="button"
                  aria-label="Mover para cima"
                  disabled={i === 0}
                  onClick={() => moverCategoria(c.id!, -1)}
                  className="rounded-lg p-1 text-suave hover:bg-superficie-2 disabled:opacity-20"
                >
                  <ChevronUp size={22} />
                </button>
                <button
                  type="button"
                  aria-label="Mover para baixo"
                  disabled={i === categorias.length - 1}
                  onClick={() => moverCategoria(c.id!, 1)}
                  className="rounded-lg p-1 text-suave hover:bg-superficie-2 disabled:opacity-20"
                >
                  <ChevronDown size={22} />
                </button>
              </div>
              <CampoTexto
                defaultValue={c.nome}
                aria-label="Nome da categoria"
                onBlur={(e) => {
                  const nome = e.target.value.trim()
                  if (nome && nome !== c.nome) atualizarCategoria(c.id!, { nome })
                  else e.target.value = c.nome
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
              <span className="w-12 shrink-0 text-center text-sm text-suave" title="Produtos nesta categoria">
                {contagem(c.id)}
              </span>
              <Botao variante="fantasma" aria-label={`Excluir ${c.nome}`} onClick={() => excluir(c)} className="text-perigo">
                <Trash2 size={20} />
              </Botao>
            </div>
            <SeletorCor tamanho="sm" valor={c.cor} aoMudar={(cor) => atualizarCategoria(c.id!, { cor })} rotuloSemCor="Sem cor" />
            {(() => {
              const grupos = gruposDe(c)
              if (grupos.length < 2) return null
              return (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-suave">Ordem no caixa:</span>
                  {grupos.map((g, j) => (
                    <span key={g} className="flex items-center rounded-xl border border-borda bg-fundo">
                      <button
                        type="button"
                        aria-label={`Mover ${g} para a esquerda`}
                        disabled={j === 0}
                        onClick={() => moverGrupo(c, grupos, j, -1)}
                        className="flex h-9 w-8 items-center justify-center text-suave disabled:opacity-20"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <span className="px-1 text-sm font-semibold">{g}</span>
                      <button
                        type="button"
                        aria-label={`Mover ${g} para a direita`}
                        disabled={j === grupos.length - 1}
                        onClick={() => moverGrupo(c, grupos, j, 1)}
                        className="flex h-9 w-8 items-center justify-center text-suave disabled:opacity-20"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </span>
                  ))}
                </div>
              )
            })()}
          </li>
        ))}
      </ul>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          adicionar()
        }}
      >
        <CampoTexto value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova categoria" />
        <Botao type="submit" variante="primario" disabled={!nova.trim()}>
          <Plus size={20} /> Adicionar
        </Botao>
      </form>
    </Modal>
  )
}
