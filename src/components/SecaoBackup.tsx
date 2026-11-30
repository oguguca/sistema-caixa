import { useRef, useState } from 'react'
import { DatabaseBackup, Upload } from 'lucide-react'
import { gerarBackup, restaurarBackup, resumirBackup, validarBackup } from '../db/backup'
import { baixarArquivo, carimboArquivo } from '../utils/arquivo'
import { formatarDataHora } from '../utils/data'
import { useAvisar } from './Avisos'
import { Botao } from './Botao'
import { useConfirmar } from './Confirmacao'
import { Secao } from './Secao'

const CHAVE_ULTIMO = 'ultimoBackup'

export function SecaoBackup() {
  const avisar = useAvisar()
  const confirmar = useConfirmar()
  const entrada = useRef<HTMLInputElement>(null)
  const [ultimo, setUltimo] = useState(() => Number(localStorage.getItem(CHAVE_ULTIMO)) || null)

  const baixar = async () => {
    const backup = await gerarBackup()
    baixarArquivo(`backup-caixa_${carimboArquivo()}.json`, JSON.stringify(backup))
    localStorage.setItem(CHAVE_ULTIMO, String(backup.criadoEm))
    setUltimo(backup.criadoEm)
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
              Todos os dados atuais deste aparelho serão substituídos. Isso não pode ser desfeito.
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
        Os dados ficam guardados só neste aparelho, dentro do navegador. Baixe um backup com frequência e guarde em outro
        lugar (pendrive, Google Drive, e-mail). Limpar os dados do navegador apaga tudo.
      </p>
      <p className="num text-sm">
        Último backup baixado neste aparelho:{' '}
        <strong className={ultimo ? '' : 'text-alerta'}>{ultimo ? formatarDataHora(ultimo) : 'nunca'}</strong>
      </p>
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
