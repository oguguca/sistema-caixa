import { TABELAS, type BancoCaixa, type NomeTabela } from '../db/banco'
import { semRastrear, type ControleSinc, type FilaExclusoes } from './rastreamento'

/** Linha como fica guardada na nuvem. */
export interface LinhaRemota {
  tabela: string
  id: string
  dados: Record<string, unknown> | null
  excluido: boolean
  atualizado_em: string
}

export type LinhaEnvio = Omit<LinhaRemota, 'atualizado_em'>

/** O que a sincronização precisa da nuvem. Nos testes é trocado por uma versão em memória. */
export interface Remoto {
  enviar(linhas: LinhaEnvio[]): Promise<void>
  /** Linhas com atualizado_em >= desde (ou todas), em ordem crescente de atualizado_em. */
  buscar(desde: string | null, limite: number): Promise<LinhaRemota[]>
  /** Quantos registros não excluídos a conta tem na nuvem. */
  contar(): Promise<number>
}

/** Onde guardar até que ponto já foi baixado da nuvem. */
export interface Marcador {
  ler(): string | null
  gravar(valor: string): void
}

const POR_PAGINA = 500
/** Margem ao baixar: pega de novo o último minuto para não perder alterações gravadas quase ao mesmo tempo. */
const MARGEM_MS = 60_000

const tirarControle = (registro: Record<string, unknown>) => {
  const { sincPendente: _p, sincRev: _r, ...dados } = registro as Record<string, unknown> & ControleSinc
  return dados
}

const chaveLocal = (tabela: NomeTabela, id: string) => (tabela === 'config' ? id : Number(id))

const ehTabela = (nome: string): nome is NomeTabela => (TABELAS as readonly string[]).includes(nome)

/** Envia exclusões e registros pendentes. Devolve quantos itens subiram. */
export async function enviarPendencias(banco: BancoCaixa, remoto: Remoto, fila: FilaExclusoes): Promise<number> {
  let enviados = 0

  // Exclusões primeiro: se o registro foi apagado e criado de novo, a criação chega depois e vale.
  const exclusoes = fila.ler()
  if (exclusoes.length > 0) {
    await remoto.enviar(
      exclusoes.map((item) => {
        const [tabela, id] = item.split('|')
        return { tabela, id, dados: null, excluido: true }
      }),
    )
    fila.remover(exclusoes)
    enviados += exclusoes.length
  }

  for (const nome of TABELAS) {
    const tabela = banco.table(nome)
    const pendentes = (await tabela.where('sincPendente').equals(1).toArray()) as (Record<string, unknown> &
      ControleSinc)[]
    if (pendentes.length === 0) continue
    const campoChave = tabela.schema.primKey.keyPath as string

    await remoto.enviar(
      pendentes.map((r) => ({ tabela: nome, id: String(r[campoChave]), dados: tirarControle(r), excluido: false })),
    )

    // Só tira a marca se o registro não mudou enquanto subia (senão a mudança nova ficaria para trás).
    await semRastrear(banco, nome, async () => {
      for (const enviado of pendentes) {
        const atual = (await tabela.get(enviado[campoChave] as never)) as ControleSinc | undefined
        if (atual && atual.sincRev === enviado.sincRev)
          await tabela.update(enviado[campoChave] as never, { sincPendente: 0 })
      }
    })
    enviados += pendentes.length
  }
  return enviados
}

/** Baixa e aplica o que mudou na nuvem desde a última vez. Devolve quantas linhas chegaram. */
export async function baixarAlteracoes(banco: BancoCaixa, remoto: Remoto, marcador: Marcador): Promise<number> {
  const ultimo = marcador.ler()
  let desde = ultimo ? new Date(new Date(ultimo).getTime() - MARGEM_MS).toISOString() : null
  let recebidas = 0

  for (;;) {
    const pagina = await remoto.buscar(desde, POR_PAGINA)
    if (pagina.length === 0) break

    for (const nome of TABELAS) {
      const linhas = pagina.filter((l) => l.tabela === nome)
      if (linhas.length === 0) continue
      const tabela = banco.table(nome)
      await semRastrear(banco, nome, async () => {
        for (const linha of linhas) {
          const chave = chaveLocal(nome, linha.id)
          const local = (await tabela.get(chave as never)) as ControleSinc | undefined
          // Alteração local ainda não enviada vence: ela sobe na próxima sincronização.
          if (local?.sincPendente === 1) continue
          if (linha.excluido || !linha.dados) await tabela.delete(chave as never)
          else await tabela.put({ ...linha.dados, sincPendente: 0 })
        }
      })
    }
    recebidas += pagina.filter((l) => ehTabela(l.tabela)).length

    const fim = pagina[pagina.length - 1].atualizado_em
    if (fim > (marcador.ler() ?? '')) marcador.gravar(fim)
    if (pagina.length < POR_PAGINA || fim === desde) break
    desde = fim
  }
  return recebidas
}

/** Uma rodada completa: sobe o que mudou aqui e depois baixa o que mudou em outros aparelhos. */
export async function sincronizar(banco: BancoCaixa, remoto: Remoto, fila: FilaExclusoes, marcador: Marcador) {
  const enviados = await enviarPendencias(banco, remoto, fila)
  const recebidos = await baixarAlteracoes(banco, remoto, marcador)
  return { enviados, recebidos }
}

/** Quantas alterações do aparelho ainda não chegaram à nuvem. */
export async function contarPendencias(banco: BancoCaixa, fila: FilaExclusoes): Promise<number> {
  let total = fila.ler().length
  for (const nome of TABELAS) total += await banco.table(nome).where('sincPendente').equals(1).count()
  return total
}
