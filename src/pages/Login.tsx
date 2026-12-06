import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, Eye, EyeOff, WifiOff } from 'lucide-react'
import type { AuthError } from '@supabase/supabase-js'
import { Botao } from '../components/Botao'
import { CampoTexto, classeCampo, Rotulo } from '../components/Campo'
import { segurarEntrada } from '../nuvem/conta'
import { nuvemConfigurada, supabase } from '../nuvem/supabase'

type Modo = 'entrar' | 'criar' | 'codigo' | 'esqueci' | 'redefinir'

const SENHA_MINIMA = 8
const ESPERA_REENVIO = 60

/** Mensagens do Supabase traduzidas para quem está no balcão. */
function traduzir(erro: AuthError | Error): string {
  const codigo = 'code' in erro ? erro.code : undefined
  const mensagens: Record<string, string> = {
    invalid_credentials: 'E-mail ou senha incorretos.',
    email_not_confirmed: 'Conta ainda não ativada. Enviamos um novo código para o seu e-mail.',
    otp_expired: 'Código errado ou vencido. Confira ou peça um novo.',
    weak_password: `Senha fraca: use pelo menos ${SENHA_MINIMA} caracteres.`,
    user_already_exists: 'Este e-mail já tem conta. Entre com sua senha.',
    email_exists: 'Este e-mail já tem conta. Entre com sua senha.',
    over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos e tente de novo.',
    over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos.',
    validation_failed: 'Confira o e-mail digitado.',
    same_password: 'A nova senha precisa ser diferente da anterior.',
  }
  if (codigo && mensagens[codigo]) return mensagens[codigo]
  if (/fetch|network/i.test(erro.message)) return 'Sem conexão com a internet.'
  return erro.message
}

export default function Login() {
  const [modo, setModo] = useState<Modo>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [nome, setNome] = useState('')
  const [codigo, setCodigo] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [reenviarEm, setReenviarEm] = useState(0)
  const online = useOnline()

  useEffect(() => {
    if (reenviarEm <= 0) return
    const t = setTimeout(() => setReenviarEm(reenviarEm - 1), 1000)
    return () => clearTimeout(t)
  }, [reenviarEm])

  const irPara = (novo: Modo) => {
    setModo(novo)
    setErro('')
    setAviso('')
    setCodigo('')
    setConfirmacao('')
  }

  /** Roda a ação mostrando "aguarde" e traduzindo o erro. */
  const executar = async (acao: () => Promise<void>) => {
    setErro('')
    setOcupado(true)
    try {
      await acao()
    } catch (falha) {
      setErro(traduzir(falha as Error))
    } finally {
      setOcupado(false)
    }
  }

  const entrarComGoogle = () =>
    executar(async () => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${location.origin}${location.pathname}` },
      })
      if (error) throw error
    })

  const entrar = (e: FormEvent) => {
    e.preventDefault()
    executar(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
      if (error?.code === 'email_not_confirmed') {
        await supabase.auth.resend({ type: 'signup', email })
        setReenviarEm(ESPERA_REENVIO)
        irPara('codigo')
        setAviso(traduzir(error))
        return
      }
      if (error) throw error
    })
  }

  /** Confere a senha nova antes de enviar. Devolve a mensagem de erro, ou vazio se estiver tudo certo. */
  const problemaNaSenha = () => {
    if (senha.length < SENHA_MINIMA) return `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`
    if (senha !== confirmacao) return 'As duas senhas não são iguais. Digite de novo.'
    return ''
  }

  const criar = (e: FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) return setErro('Digite o seu nome.')
    const problema = problemaNaSenha()
    if (problema) return setErro(problema)
    executar(async () => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { data: { nome: nome.trim() } },
      })
      if (error) throw error
      // O Supabase não revela se o e-mail já existe; nesse caso volta um usuário sem identidades.
      if (data.user && data.user.identities?.length === 0) {
        irPara('entrar')
        setErro('Este e-mail já tem conta. Entre com sua senha ou use "Esqueci minha senha".')
        return
      }
      setReenviarEm(ESPERA_REENVIO)
      irPara('codigo')
    })
  }

  const ativar = (e: FormEvent) => {
    e.preventDefault()
    executar(async () => {
      const { error } = await supabase.auth.verifyOtp({ email, token: codigo.trim(), type: 'signup' })
      if (error) throw error
    })
  }

  const reenviar = (tipo: 'signup' | 'recovery') =>
    executar(async () => {
      const { error } =
        tipo === 'signup'
          ? await supabase.auth.resend({ type: 'signup', email })
          : await supabase.auth.resetPasswordForEmail(email)
      if (error) throw error
      setReenviarEm(ESPERA_REENVIO)
      setAviso('Código reenviado. Confira também a caixa de spam.')
    })

  const pedirCodigoSenha = (e: FormEvent) => {
    e.preventDefault()
    executar(async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email)
      if (error) throw error
      setReenviarEm(ESPERA_REENVIO)
      setSenha('')
      irPara('redefinir')
    })
  }

  const redefinir = (e: FormEvent) => {
    e.preventDefault()
    const problema = problemaNaSenha()
    if (problema) return setErro(problema)
    executar(async () => {
      // O código já faz o login; a tela fica aberta até a senha nova ser gravada.
      segurarEntrada(true)
      try {
        const { error } = await supabase.auth.verifyOtp({ email, token: codigo.trim(), type: 'recovery' })
        if (error) throw error
        const { error: erroSenha } = await supabase.auth.updateUser({ password: senha })
        if (erroSenha) {
          await supabase.auth.signOut({ scope: 'local' })
          throw erroSenha
        }
      } finally {
        segurarEntrada(false)
      }
    })
  }

  const campoEmail = (
    <Rotulo texto="E-mail">
      <CampoTexto
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        inputMode="email"
        required
        autoFocus={!email && modo !== 'criar'}
      />
    </Rotulo>
  )

  const campoSenha = (rotulo: string, nova: boolean) => (
    <Rotulo texto={rotulo} dica={nova ? `Pelo menos ${SENHA_MINIMA} caracteres.` : undefined}>
      <div className="relative">
        <CampoTexto
          type={verSenha ? 'text' : 'password'}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete={nova ? 'new-password' : 'current-password'}
          minLength={nova ? SENHA_MINIMA : undefined}
          required
          className="pr-12"
        />
        <button
          type="button"
          onClick={() => setVerSenha(!verSenha)}
          aria-label={verSenha ? 'Esconder senha' : 'Mostrar senha'}
          className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-suave"
        >
          {verSenha ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </Rotulo>
  )

  const campoConfirmar = (
    <Rotulo texto="Confirme a senha">
      <CampoTexto
        type={verSenha ? 'text' : 'password'}
        value={confirmacao}
        onChange={(e) => setConfirmacao(e.target.value)}
        autoComplete="new-password"
        required
        aria-invalid={confirmacao.length > 0 && confirmacao !== senha}
      />
      {confirmacao.length > 0 && confirmacao !== senha && (
        <span className="px-1 text-sm font-semibold text-perigo">As senhas não são iguais.</span>
      )}
    </Rotulo>
  )

  const campoCodigo = (
    <Rotulo texto="Código recebido por e-mail">
      <input
        value={codigo}
        onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 10))}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="000000"
        required
        autoFocus
        className={`${classeCampo.replace('text-lg', 'text-2xl')} num text-center tracking-[0.4em]`}
      />
    </Rotulo>
  )

  const botaoReenviar = (tipo: 'signup' | 'recovery') => (
    <Botao variante="fantasma" disabled={reenviarEm > 0 || ocupado} onClick={() => reenviar(tipo)}>
      {reenviarEm > 0 ? `Reenviar código em ${reenviarEm}s` : 'Reenviar código'}
    </Botao>
  )

  if (!nuvemConfigurada) {
    return (
      <Moldura titulo="Configuração pendente">
        <p className="text-suave">
          Preencha o arquivo <code>.env.local</code> com os dados do projeto Supabase (veja o <code>.env.example</code>)
          e reinicie o sistema.
        </p>
      </Moldura>
    )
  }

  return (
    <Moldura
      titulo={
        {
          entrar: 'Entrar',
          criar: 'Criar conta',
          codigo: 'Ative sua conta',
          esqueci: 'Esqueci minha senha',
          redefinir: 'Nova senha',
        }[modo]
      }
      voltar={modo === 'entrar' ? undefined : () => irPara('entrar')}
    >
      {!online && (
        <p className="flex items-center gap-2 rounded-2xl bg-alerta/15 p-3 font-semibold">
          <WifiOff size={20} /> Sem internet. Conecte o aparelho para entrar.
        </p>
      )}
      {erro && (
        <p role="alert" className="rounded-2xl bg-perigo/10 p-3 font-semibold text-perigo">
          {erro}
        </p>
      )}
      {aviso && !erro && <p className="rounded-2xl bg-superficie-2 p-3">{aviso}</p>}

      {(modo === 'entrar' || modo === 'criar') && (
        <>
          <Botao className="w-full" tamanho="lg" onClick={entrarComGoogle} disabled={ocupado || !online}>
            <LogoGoogle /> Continuar com Google
          </Botao>
          <div className="flex items-center gap-3 text-sm text-suave">
            <span className="h-px flex-1 bg-borda" /> ou com e-mail <span className="h-px flex-1 bg-borda" />
          </div>
        </>
      )}

      {modo === 'entrar' && (
        <form className="grid gap-4" onSubmit={entrar}>
          {campoEmail}
          {campoSenha('Senha', false)}
          <Botao type="submit" variante="primario" tamanho="lg" disabled={ocupado || !online}>
            {ocupado ? 'Entrando…' : 'Entrar'}
          </Botao>
          <div className="flex flex-wrap justify-between gap-2">
            <Botao variante="fantasma" onClick={() => irPara('esqueci')}>
              Esqueci minha senha
            </Botao>
            <Botao variante="fantasma" onClick={() => irPara('criar')}>
              Criar conta
            </Botao>
          </div>
        </form>
      )}

      {modo === 'criar' && (
        <form className="grid gap-4" onSubmit={criar}>
          <Rotulo texto="Seu nome">
            <CampoTexto
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoComplete="name"
              autoCapitalize="words"
              required
              autoFocus
            />
          </Rotulo>
          {campoEmail}
          {campoSenha('Crie uma senha', true)}
          {campoConfirmar}
          <Botao type="submit" variante="primario" tamanho="lg" disabled={ocupado || !online}>
            {ocupado ? 'Criando…' : 'Criar conta'}
          </Botao>
          <p className="text-sm text-suave">Vamos enviar um código para o seu e-mail para ativar a conta.</p>
        </form>
      )}

      {modo === 'codigo' && (
        <form className="grid gap-4" onSubmit={ativar}>
          <p>
            Enviamos um código para <strong>{email}</strong>. Confira também a caixa de spam.
          </p>
          {campoCodigo}
          <Botao type="submit" variante="primario" tamanho="lg" disabled={ocupado || codigo.length < 6}>
            {ocupado ? 'Ativando…' : 'Ativar conta'}
          </Botao>
          {botaoReenviar('signup')}
        </form>
      )}

      {modo === 'esqueci' && (
        <form className="grid gap-4" onSubmit={pedirCodigoSenha}>
          <p className="text-suave">Digite o e-mail da conta. Vamos enviar um código para criar uma senha nova.</p>
          {campoEmail}
          <Botao type="submit" variante="primario" tamanho="lg" disabled={ocupado || !online}>
            {ocupado ? 'Enviando…' : 'Enviar código'}
          </Botao>
        </form>
      )}

      {modo === 'redefinir' && (
        <form className="grid gap-4" onSubmit={redefinir}>
          <p>
            Enviamos um código para <strong>{email}</strong>.
          </p>
          {campoCodigo}
          {campoSenha('Nova senha', true)}
          {campoConfirmar}
          <Botao type="submit" variante="primario" tamanho="lg" disabled={ocupado || codigo.length < 6}>
            {ocupado ? 'Salvando…' : 'Salvar nova senha e entrar'}
          </Botao>
          {botaoReenviar('recovery')}
        </form>
      )}
    </Moldura>
  )
}

function Moldura({ titulo, voltar, children }: { titulo: string; voltar?: () => void; children: ReactNode }) {
  return (
    <main className="flex min-h-full items-center justify-center p-4">
      <div className="grid w-full max-w-sm gap-4">
        <div className="grid justify-items-center gap-2 text-center">
          <img src="/icone.svg" alt="" className="h-16 w-16" />
          <p className="text-sm font-semibold text-suave">Sistema de Caixa</p>
        </div>
        <section className="grid gap-4 rounded-[28px] bg-superficie p-6 shadow-cartao">
          <div className="flex items-center gap-2">
            {voltar && (
              <button
                type="button"
                onClick={voltar}
                aria-label="Voltar"
                className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-suave hover:bg-preenchimento"
              >
                <ArrowLeft size={22} />
              </button>
            )}
            <h1 className="text-[28px] leading-tight font-bold tracking-tight">{titulo}</h1>
          </div>
          {children}
        </section>
      </div>
    </main>
  )
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const atualizar = () => setOnline(navigator.onLine)
    window.addEventListener('online', atualizar)
    window.addEventListener('offline', atualizar)
    return () => {
      window.removeEventListener('online', atualizar)
      window.removeEventListener('offline', atualizar)
    }
  }, [])
  return online
}

function LogoGoogle() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  )
}
