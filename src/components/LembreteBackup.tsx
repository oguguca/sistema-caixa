import { useLiveQuery } from 'dexie-react-hooks'
import { DatabaseBackup } from 'lucide-react'
import { db } from '../db/banco'
import { baixarBackup, useUltimoBackup } from '../db/backupLocal'
import { diasDesde, precisaLembrarBackup } from '../utils/lembrete'
import { useAvisar } from './Avisos'
import { Botao } from './Botao'

/** Aviso para baixar backup quando há vendas que ainda não estão em nenhum backup. */
export function LembreteBackup() {
  const avisar = useAvisar()
  const ultimo = useUltimoBackup()
  const vendasNovas = useLiveQuery(() => db.vendas.where('criadaEm').above(ultimo ?? 0).count(), [ultimo]) ?? 0
  const agora = Date.now()

  if (!precisaLembrarBackup(ultimo, agora, vendasNovas > 0)) return null

  return (
    <div className="nao-imprimir flex flex-wrap items-center gap-3 rounded-2xl bg-alerta/15 p-4">
      <DatabaseBackup size={28} className="shrink-0 text-alerta" aria-hidden />
      <p className="min-w-0 flex-1">
        <strong>
          {ultimo === null ? 'Nenhum backup feito ainda.' : `Último backup há ${diasDesde(ultimo, agora)} dias.`}
        </strong>{' '}
        <span className="text-suave">
          {vendasNovas} venda(s) só existem neste aparelho. Se o navegador for limpo, elas se perdem.
        </span>
      </p>
      <Botao
        variante="primario"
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
