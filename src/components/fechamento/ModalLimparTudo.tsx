import { useEffect, useState } from 'react'
import { DatabaseBackup, Trash2 } from 'lucide-react'
import { baixarBackup } from '../../db/backupLocal'
import { contarMovimentacao, limparMovimentacao, type ContagemMovimentacao } from '../../db/caixa'
import { useAvisar } from '../Avisos'
import { Botao } from '../Botao'
import { CampoTexto, Rotulo } from '../Campo'
import { Modal } from '../Modal'

const PALAVRA = 'LIMPAR'

/**
 * Zera vendas, caixas, sangrias/suprimentos e comandas abertas.
 * Por ser irreversível, só libera o botão depois de digitar LIMPAR, e oferece baixar backup antes.
 */
export function ModalLimparTudo({ aoFechar }: { aoFechar: () => void }) {
  const avisar = useAvisar()
  const [contagem, setContagem] = useState<ContagemMovimentacao | null>(null)
  const [texto, setTexto] = useState('')
  const [limpando, setLimpando] = useState(false)

  useEffect(() => {
    contarMovimentacao().then(setContagem)
  }, [])

  const liberado = texto.trim().toUpperCase() === PALAVRA && !limpando

  const limpar = async () => {
    if (!liberado) return
    setLimpando(true)
    try {
      await limparMovimentacao()
      localStorage.removeItem('comandaAtiva')
      avisar('Vendas e fechamentos apagados. O caixa está zerado.')
      aoFechar()
    } catch (falha) {
      avisar((falha as Error).message, 'erro')
      setLimpando(false)
    }
  }

  const itens = contagem
    ? [
        [contagem.vendas, 'venda(s), inclusive canceladas'],
        [contagem.caixas, 'caixa(s): o aberto e todos os fechamentos anteriores'],
        [contagem.movimentos, 'sangria(s) e suprimento(s)'],
        [contagem.comandas, 'comanda(s) aberta(s) na tela do Caixa'],
      ].filter(([n]) => (n as number) > 0)
    : []

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Limpar tudo do fechamento?"
      largura="max-w-md"
      rodape={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao variante="perigo" type="submit" form="form-limpar" disabled={!liberado}>
            <Trash2 size={20} /> Apagar tudo
          </Botao>
        </>
      }
    >
      <form
        id="form-limpar"
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          limpar()
        }}
      >
        {contagem && itens.length === 0 ? (
          <p className="text-suave">Não há vendas nem fechamentos para apagar.</p>
        ) : (
          <>
            <div>
              <p>Será apagado deste aparelho:</p>
              <ul className="num mt-2 grid gap-1 rounded-2xl bg-superficie-2 p-3">
                {itens.map(([n, rotulo]) => (
                  <li key={rotulo as string}>
                    <strong>{n as number}</strong> {rotulo}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-suave">
                O relatório de lucro bruto também zera. Produtos, categorias, compras e ajustes continuam.
              </p>
            </div>
            <p className="font-semibold text-perigo">Isso não pode ser desfeito.</p>
            <div>
              <Botao
                onClick={async () => {
                  await baixarBackup()
                  avisar('Backup baixado. Guarde o arquivo antes de limpar.')
                }}
              >
                <DatabaseBackup size={20} /> Baixar backup antes
              </Botao>
            </div>
            <Rotulo texto={`Para confirmar, digite ${PALAVRA}`}>
              <CampoTexto
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                placeholder={PALAVRA}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </Rotulo>
          </>
        )}
      </form>
    </Modal>
  )
}
