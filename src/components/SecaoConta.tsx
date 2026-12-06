import { Cloud, CloudAlert, CloudOff, LogOut, RefreshCw } from 'lucide-react'
import { sairDaConta, useConta } from '../nuvem/conta'
import { sincronizarAgora, useSincronizacao, type EstadoSinc } from '../nuvem/sincronizador'
import { formatarHora } from '../utils/data'
import { Botao } from './Botao'
import { useConfirmar } from './Confirmacao'
import { Secao } from './Secao'

/** Texto e ícone do estado da sincronização, usados aqui e na barra lateral. */
export function descreverSinc(s: EstadoSinc) {
  if (s.fase === 'sincronizando') return { Icone: RefreshCw, texto: 'Sincronizando…', cor: 'text-suave' }
  if (s.fase === 'offline')
    return {
      Icone: CloudOff,
      texto: s.pendentes > 0 ? `Sem internet · ${s.pendentes} alteração(ões) esperando` : 'Sem internet',
      cor: 'text-alerta',
    }
  if (s.fase === 'erro') return { Icone: CloudAlert, texto: 'Não foi possível sincronizar', cor: 'text-perigo' }
  if (s.pendentes > 0) return { Icone: Cloud, texto: `${s.pendentes} alteração(ões) para enviar`, cor: 'text-suave' }
  return { Icone: Cloud, texto: 'Tudo salvo na nuvem', cor: 'text-sucesso' }
}

/** Traduz o erro técnico da sincronização para algo que o dono do comércio entenda e saiba resolver. */
function explicarErro(erro: string): string {
  if (/could not find the table|schema cache|relation .* does not exist/i.test(erro))
    return 'O banco na nuvem ainda não foi criado. Rode o arquivo supabase/schema.sql no Supabase.'
  if (/jwt|token|not authorized|permission denied|401|403/i.test(erro))
    return 'O login venceu. Saia da conta e entre de novo.'
  if (/fetch|network|failed to load|timeout/i.test(erro))
    return 'Sem conexão com o servidor. Tentamos de novo sozinhos.'
  return 'Tentamos de novo em alguns segundos. Seus dados continuam salvos neste aparelho.'
}

export function SecaoConta() {
  const conta = useConta()
  const sinc = useSincronizacao()
  const confirmar = useConfirmar()
  const { Icone, texto, cor } = descreverSinc(sinc)
  const usuario = !conta.carregando ? conta.usuario : null

  const sair = async () => {
    const ok = await confirmar({
      titulo: 'Sair da conta?',
      mensagem:
        sinc.pendentes > 0 ? (
          <p>
            Ainda há <strong>{sinc.pendentes} alteração(ões)</strong> que não chegaram à nuvem. Elas ficam guardadas
            neste aparelho e sobem quando você entrar de novo aqui.
          </p>
        ) : (
          <p>Seus dados estão salvos na nuvem. Para voltar, entre com a mesma conta.</p>
        ),
      confirmar: 'Sair',
      perigo: sinc.pendentes > 0,
    })
    if (ok) await sairDaConta()
  }

  return (
    <Secao titulo="Conta">
      <p>
        Conectado como <strong>{usuario?.nome || usuario?.email}</strong>
        {usuario?.nome && <span className="text-suave"> ({usuario.email})</span>}
      </p>
      <p className={`flex items-center gap-2 font-semibold ${cor}`} aria-live="polite">
        <Icone size={20} className={sinc.fase === 'sincronizando' ? 'motion-safe:animate-spin' : ''} /> {texto}
      </p>
      {sinc.fase === 'erro' && sinc.erro && <p className="text-sm text-suave">{explicarErro(sinc.erro)}</p>}
      {sinc.ultimaVez && <p className="text-sm text-suave">Última sincronização às {formatarHora(sinc.ultimaVez)}.</p>}
      <div className="flex flex-wrap gap-2">
        <Botao onClick={() => sincronizarAgora()} disabled={sinc.fase === 'sincronizando'}>
          <RefreshCw size={20} /> Sincronizar agora
        </Botao>
        <Botao onClick={sair}>
          <LogOut size={20} /> Sair da conta
        </Botao>
      </div>
    </Secao>
  )
}
