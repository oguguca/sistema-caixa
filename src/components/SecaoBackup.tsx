import { useEffect, useRef, useState } from 'react'
import { DatabaseBackup, Upload } from 'lucide-react'
import { restaurarBackup, resumirBackup, validarBackup } from '../db/backup'
import { baixarBackup, protegerArmazenamento, useUltimoBackup } from '../db/backupLocal'
import { formatarDataHora } from '../utils/data'
import { useAvisar } from './Avisos'
import { Botao } from './Botao'
import { useConfirmar } from './Confirmacao'
import { Secao } from './Secao'

export function SecaoBackup() {
  const avisar = useAvisar()
  const confirmar = useConfirmar()
  const entrada = useRef<HTMLInputElement>(null)
  const ultimo = useUltimoBackup()
  const [protegido, setProtegido] = useState<boolean | null>(null)

  useEffect(() => {
    protegerArmazenamento().then(setProtegido)
  }, [])

  const baixar = async () => {
    await baixarBackup()
    avisar('Backup baixado')
  }

  const restaurar = async (arquivo: File) => {
    try {
      const backup = validarBackup(JSON.parse(await arquivo.text()))
      const r = resumirBackup(backup)
      const ok = await confirmar({
        titulo: 'Restaurar backup?',
        mensagem: (
          <>
            <p>
              Backup de <strong>{formatarDataHora(backup.criadoEm)}</strong> com {r.produtos} produtos, {r.vendas} vendas,{' '}
              {r.caixas} caixas e {r.compras} compras.
            </p>
            <p className="mt-2 font-semibold text-perigo">
              Todos os dados atuais da sua conta serão substituídos, inclusive nos outros aparelhos. Isso não pode ser desfeito.
            </p>
            <p className="mt-2 text-base text-suave">Dica: baixe um backup dos dados atuais antes, por segurança.</p>
          </>
        ),
        confirmar: 'Substituir tudo',
        perigo: true,
      })
      if (!ok) return
      await restaurarBackup(backup)
      avisar('Backup restaurado')
    } catch (falha) {
      avisar(falha instanceof SyntaxError ? 'Arquivo inválido (não é JSON).' : (falha as Error).message, 'erro')
    }
  }

  return (
    <Secao titulo="Backup">
      <p className="text-suave">
        Seus dados ficam salvos na sua conta, na nuvem, e também neste aparelho. O backup é uma cópia extra em arquivo,
        útil para guardar um retrato do comércio ou levar os dados para outra conta.
      </p>
      <p className="num text-sm">
        Último backup baixado neste aparelho:{' '}
        <strong className={ultimo ? '' : 'text-alerta'}>{ultimo ? formatarDataHora(ultimo) : 'nunca'}</strong>
      </p>
      {protegido !== null && (
        <p className="text-sm">
          Proteção contra limpeza automática do navegador:{' '}
          {protegido ? (
            <strong className="text-sucesso">ativa</strong>
          ) : (
            <>
              <strong className="text-alerta">não concedida</strong>
              <span className="text-suave"> (instalar o sistema como aplicativo costuma liberar)</span>
            </>
          )}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Botao variante="primario" onClick={baixar}>
          <DatabaseBackup size={20} /> Baixar backup
        </Botao>
        <Botao onClick={() => entrada.current?.click()}>
          <Upload size={20} /> Restaurar backup
        </Botao>
        <input
          ref={entrada}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const arquivo = e.target.files?.[0]
            if (arquivo) restaurar(arquivo)
            e.target.value = ''
          }}
        />
      </div>
    </Secao>
  )
}
