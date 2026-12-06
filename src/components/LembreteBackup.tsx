import { useLiveQuery } from 'dexie-react-hooks'
import { DatabaseBackup } from 'lucide-react'
import { db } from '../db/banco'
import { baixarBackup, useUltimoBackup } from '../db/backupLocal'
import { useSincronizacao } from '../nuvem/sincronizador'
import { diasDesde, precisaLembrarBackup } from '../utils/lembrete'
import { useAvisar } from './Avisos'
import { Botao } from './Botao'

/**
 * Aviso para baixar backup quando há vendas que ainda não estão em nenhum backup.
 * Com tudo salvo na nuvem o aviso some: só aparece se o aparelho está há tempo sem conseguir sincronizar.
 */
export function LembreteBackup() {
  const avisar = useAvisar()
  const sinc = useSincronizacao()
  const ultimo = useUltimoBackup()
  const vendasNovas =
    useLiveQuery(
      () =>
        db.vendas
          .where('criadaEm')
          .above(ultimo ?? 0)
          .count(),
      [ultimo],
    ) ?? 0
  const agora = Date.now()

  const salvoNaNuvem = sinc.ultimaVez !== null && sinc.pendentes === 0
  if (salvoNaNuvem || !precisaLembrarBackup(ultimo, agora, vendasNovas > 0)) return null

  return (
    <div className="nao-imprimir grid gap-3 rounded-[22px] bg-alerta/15 p-4 sm:flex sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <DatabaseBackup size={28} className="shrink-0 text-alerta" aria-hidden />
        <p className="min-w-0 flex-1">
          <strong>
            {ultimo === null ? 'Nenhum backup feito ainda.' : `Último backup há ${diasDesde(ultimo, agora)} dias.`}
          </strong>{' '}
          <span className="text-suave">
            Há alterações que ainda não chegaram à nuvem. Se o navegador for limpo antes de sincronizar, elas se perdem.
          </span>
        </p>
      </div>
      <Botao
        variante="primario"
        className="w-full sm:w-auto"
        onClick={async () => {
          await baixarBackup()
          avisar('Backup baixado. Guarde o arquivo fora deste aparelho.')
        }}
      >
        <DatabaseBackup size={20} /> Baixar backup
      </Botao>
    </div>
  )
}
