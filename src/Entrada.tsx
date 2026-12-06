import { useEffect, useState } from 'react'
import { CloudUpload } from 'lucide-react'
import App from './App'
import { useAvisar } from './components/Avisos'
import { Botao } from './components/Botao'
import { Modal } from './components/Modal'
import { abrirBancoDaConta, dadosDoAparelho, importarDoAparelho, type ResumoAparelho } from './nuvem/abrirConta'
import { useConta, useSegurandoEntrada, type Usuario } from './nuvem/conta'
import { sincronizarAgora } from './nuvem/sincronizador'
import Login from './pages/Login'

/** Decide o que mostrar: carregando, tela de login ou o sistema com o banco da conta. */
export default function Entrada() {
  const conta = useConta()
  const segurando = useSegurandoEntrada()

  if (conta.carregando) return <div className="h-full" aria-busy />
  if (!conta.usuario || segurando) return <Login />
  return <ContaAberta key={conta.usuario.id} usuario={conta.usuario} />
}

function ContaAberta({ usuario }: { usuario: Usuario }) {
  // Abre o banco da conta antes da primeira tela, para nenhuma consulta cair no banco errado.
  const [conta] = useState(() => abrirBancoDaConta(usuario.id))
  useEffect(() => conta.iniciar(), [conta])

  return (
    <>
      <App />
      <PerguntaImportar conta={conta} usuarioId={usuario.id} />
    </>
  )
}

/**
 * Quem já usava o sistema neste aparelho antes do login: oferece levar esses dados para a conta.
 * Só pergunta uma vez, e só se a conta ainda estiver vazia na nuvem (para não misturar dois comércios).
 */
function PerguntaImportar({ conta, usuarioId }: { conta: ReturnType<typeof abrirBancoDaConta>; usuarioId: string }) {
  const avisar = useAvisar()
  const chave = `importacaoPerguntada:${usuarioId}`
  const [resumo, setResumo] = useState<ResumoAparelho | null>(null)
  const [importando, setImportando] = useState(false)

  useEffect(() => {
    if (localStorage.getItem(chave)) return
    let ativo = true
    ;(async () => {
      const local = await dadosDoAparelho()
      if (!local) return localStorage.setItem(chave, '1')
      const naNuvem = await conta.remoto.contar().catch(() => null)
      // Sem internet não dá para saber se a conta está vazia: pergunta numa próxima abertura.
      if (naNuvem === null || !ativo) return
      if (naNuvem > 0) return localStorage.setItem(chave, '1')
      setResumo(local)
    })()
    return () => {
      ativo = false
    }
  }, [chave, conta])

  if (!resumo) return null

  const fechar = () => {
    localStorage.setItem(chave, '1')
    setResumo(null)
  }

  const importar = async () => {
    setImportando(true)
    try {
      await importarDoAparelho(conta.banco)
      fechar()
      avisar('Dados enviados para a sua conta.')
      sincronizarAgora()
    } catch (falha) {
      avisar((falha as Error).message, 'erro')
      setImportando(false)
    }
  }

  return (
    <Modal
      aberto
      aoFechar={fechar}
      titulo="Usar os dados deste aparelho?"
      largura="max-w-md"
      rodape={
        <>
          <Botao onClick={fechar} disabled={importando}>
            Começar do zero
          </Botao>
          <Botao variante="primario" onClick={importar} disabled={importando} data-autofocus>
            <CloudUpload size={20} /> {importando ? 'Enviando…' : 'Levar para a conta'}
          </Botao>
        </>
      }
    >
      <div className="grid gap-3">
        <p>
          Este aparelho já tem <strong>{resumo.produtos} produto(s)</strong> e <strong>{resumo.vendas} venda(s)</strong>{' '}
          de antes do login.
        </p>
        <p>Levando para a sua conta, eles ficam salvos na nuvem e aparecem em qualquer aparelho em que você entrar.</p>
        <p className="text-sm text-suave">Começando do zero, os dados antigos continuam guardados neste aparelho.</p>
      </div>
    </Modal>
  )
}
