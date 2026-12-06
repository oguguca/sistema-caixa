import Dexie from 'dexie'
import { BancoCaixa, nomeBancoDoUsuario, TABELAS, usarBanco } from '../db/banco'
import { ativarRastreamento, filaNoNavegador } from '../sync/rastreamento'
import { remotoSupabase } from './remoto'
import { iniciarSincronizacao, marcadorNoNavegador } from './sincronizador'

/**
 * Abre o banco local da conta e passa o app a usá-lo. Chame antes de mostrar as telas.
 * `iniciar` liga a sincronização e devolve a função que a desliga.
 */
export function abrirBancoDaConta(usuarioId: string) {
  // Reaproveita a conta já aberta: o React pode montar a tela duas vezes, e um segundo banco
  // fecharia o primeiro, deixando a sincronização presa a um banco fechado.
  if (contaAberta?.usuarioId === usuarioId) return contaAberta.conta
  const conta = criarConta(usuarioId)
  contaAberta = { usuarioId, conta }
  return conta
}

let contaAberta: { usuarioId: string; conta: ReturnType<typeof criarConta> } | null = null

function criarConta(usuarioId: string) {
  const banco = new BancoCaixa(nomeBancoDoUsuario(usuarioId))
  const fila = filaNoNavegador(`sincExclusoes:${usuarioId}`)
  let avisarMudanca = () => {}
  ativarRastreamento(banco, fila, () => avisarMudanca())
  usarBanco(banco)

  return {
    banco,
    remoto: remotoSupabase(usuarioId),
    iniciar() {
      const sinc = iniciarSincronizacao(banco, this.remoto, fila, marcadorNoNavegador(`sincMarcador:${usuarioId}`))
      avisarMudanca = sinc.aoMudar
      return () => {
        avisarMudanca = () => {}
        sinc.parar()
      }
    },
  }
}

/** Banco usado antes de existir login: os dados de quem já usava o sistema neste aparelho. */
const BANCO_ANTIGO = 'sistema-caixa'

export interface ResumoAparelho {
  produtos: number
  vendas: number
  total: number
}

/** O que existe no banco antigo deste aparelho, ou null se não houver nada. */
export async function dadosDoAparelho(): Promise<ResumoAparelho | null> {
  if (!(await Dexie.exists(BANCO_ANTIGO))) return null
  const antigo = new BancoCaixa(BANCO_ANTIGO)
  try {
    let total = 0
    for (const nome of TABELAS) total += await antigo.table(nome).count()
    if (total === 0) return null
    return { produtos: await antigo.produtos.count(), vendas: await antigo.vendas.count(), total }
  } finally {
    antigo.close()
  }
}

/** Copia os dados do banco antigo para a conta. Eles sobem para a nuvem na próxima sincronização. */
export async function importarDoAparelho(destino: BancoCaixa) {
  const antigo = new BancoCaixa(BANCO_ANTIGO)
  try {
    const dados = await Promise.all(TABELAS.map((nome) => antigo.table(nome).toArray()))
    await destino.transaction('rw', destino.tables, async () => {
      for (const [i, nome] of TABELAS.entries()) {
        const linhas = dados[i].map(({ sincPendente: _p, sincRev: _r, ...resto }) => resto)
        await destino.table(nome).bulkPut(linhas)
      }
    })
  } finally {
    antigo.close()
  }
}
