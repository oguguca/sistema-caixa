import type { Transaction } from 'dexie'
import { TABELAS, type BancoCaixa, type NomeTabela } from '../db/banco'

/** Campos de controle da sincronização gravados junto de cada registro (nunca vão para a nuvem). */
export interface ControleSinc {
  sincPendente?: 0 | 1
  sincRev?: string
}

/** Exclusões feitas no aparelho que ainda precisam ser avisadas à nuvem ("tabela|id"). */
export interface FilaExclusoes {
  ler(): string[]
  adicionar(itens: string[]): void
  remover(itens: string[]): void
}

export function filaNoNavegador(chave: string): FilaExclusoes {
  const ler = (): string[] => JSON.parse(localStorage.getItem(chave) ?? '[]')
  const gravar = (itens: string[]) => localStorage.setItem(chave, JSON.stringify(itens))
  return {
    ler,
    adicionar: (itens) => gravar([...new Set([...ler(), ...itens])]),
    remover: (itens) => {
      const tirar = new Set(itens)
      gravar(ler().filter((i) => !tirar.has(i)))
    },
  }
}

export function filaEmMemoria(): FilaExclusoes {
  let lista: string[] = []
  return {
    ler: () => [...lista],
    adicionar: (itens) => (lista = [...new Set([...lista, ...itens])]),
    remover: (itens) => (lista = lista.filter((i) => !itens.includes(i))),
  }
}

/**
 * Id numérico único entre aparelhos: milissegundos × 1000 + sorteio.
 * Dois aparelhos criando registros ao mesmo tempo não colidem (o contador 1, 2, 3 do navegador colidiria).
 */
export function novoId(): number {
  return Date.now() * 1000 + Math.floor(Math.random() * 1000)
}

const novaRev = () => Math.random().toString(36).slice(2, 10)

/** Transações que aplicam dados vindos da nuvem: não devem virar pendência de novo. */
const transacoesDaNuvem = new WeakSet<Transaction>()

/** Roda a função numa transação cujas gravações não são rastreadas (dados vindos da nuvem). */
export async function semRastrear<T>(banco: BancoCaixa, tabela: NomeTabela, fn: () => Promise<T>): Promise<T> {
  return banco.transaction('rw', banco.table(tabela), (trans) => {
    transacoesDaNuvem.add(trans)
    return fn()
  })
}

export const chaveDoRegistro = (tabela: NomeTabela, id: unknown) => `${tabela}|${String(id)}`

/**
 * Liga o rastreamento: toda criação ou alteração marca o registro como pendente,
 * e toda exclusão entra na fila, para depois serem enviadas à nuvem.
 * `aoMudar` é chamado a cada alteração local (para agendar uma sincronização).
 */
export function ativarRastreamento(banco: BancoCaixa, fila: FilaExclusoes, aoMudar: () => void = () => {}) {
  for (const nome of TABELAS) {
    const tabela = banco.table(nome)
    const autoIncremento = tabela.schema.primKey.auto
    const campoChave = tabela.schema.primKey.keyPath as string

    tabela.hook('creating', function (chave, obj: ControleSinc & Record<string, unknown>, trans) {
      if (transacoesDaNuvem.has(trans)) return
      obj.sincPendente = 1
      obj.sincRev = novaRev()
      aoMudar()
      if (chave === undefined && autoIncremento) {
        const id = novoId()
        obj[campoChave] = id
        return id
      }
    })

    tabela.hook('updating', function (_mudancas, _chave, _obj, trans) {
      if (transacoesDaNuvem.has(trans)) return
      aoMudar()
      return { sincPendente: 1, sincRev: novaRev() }
    })

    const exclusoesPorTransacao = new WeakMap<Transaction, string[]>()
    tabela.hook('deleting', function (chave, _obj, trans) {
      if (transacoesDaNuvem.has(trans)) return
      let lista = exclusoesPorTransacao.get(trans)
      if (!lista) {
        const nova: string[] = []
        lista = nova
        exclusoesPorTransacao.set(trans, nova)
        // Só entra na fila se a transação der certo.
        trans.on('complete', () => {
          fila.adicionar(nova)
          aoMudar()
        })
      }
      lista.push(chaveDoRegistro(nome, chave))
    })
  }
}
