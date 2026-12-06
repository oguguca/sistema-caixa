import { useSyncExternalStore } from 'react'
import type { User } from '@supabase/supabase-js'
import { nuvemConfigurada, supabase } from './supabase'

export interface Usuario {
  id: string
  email: string
  nome: string
}

type Estado = { carregando: true } | { carregando: false; usuario: Usuario | null }

const CHAVE = 'contaAtual'

/** Último usuário logado: deixa o caixa abrir mesmo sem internet para renovar o login. */
const lerGuardado = (): Usuario | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? 'null')
  } catch {
    return null
  }
}

let estado: Estado = { carregando: true }
/** Enquanto a senha é redefinida, o login já vale, mas a tela de login precisa continuar aberta. */
let segurando = false
const ouvintes = new Set<() => void>()

function publicar(novo: Estado) {
  estado = novo
  ouvintes.forEach((f) => f())
}

function entrar(user: User) {
  const meta = user.user_metadata ?? {}
  // Cadastro por e-mail grava "nome"; o Google manda "full_name" ou "name".
  const nome = String(meta.nome ?? meta.full_name ?? meta.name ?? '')
  const usuario = { id: user.id, email: user.email ?? '', nome }
  localStorage.setItem(CHAVE, JSON.stringify(usuario))
  publicar({ carregando: false, usuario })
}

function sair() {
  localStorage.removeItem(CHAVE)
  publicar({ carregando: false, usuario: null })
}

async function iniciar() {
  if (!nuvemConfigurada) return publicar({ carregando: false, usuario: null })
  const guardado = lerGuardado()
  const { data, error } = await supabase.auth.getSession()
  if (data.session) entrar(data.session.user)
  // Sem internet o login não renova, mas quem já entrou neste aparelho continua usando o caixa.
  else if (error && guardado) publicar({ carregando: false, usuario: guardado })
  else if (!navigator.onLine && guardado) publicar({ carregando: false, usuario: guardado })
  else sair()

  supabase.auth.onAuthStateChange((evento, sessao) => {
    if (evento === 'SIGNED_OUT') sair()
    else if (sessao?.user && (evento === 'SIGNED_IN' || evento === 'USER_UPDATED' || evento === 'TOKEN_REFRESHED')) {
      // Trocou de conta sem sair (ex.: outra aba): recarrega para abrir o banco certo.
      if (!estado.carregando && estado.usuario && estado.usuario.id !== sessao.user.id) {
        entrar(sessao.user)
        location.reload()
        return
      }
      entrar(sessao.user)
    }
  })
}

iniciar()

const assinar = (f: () => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

/** Usuário logado (ou o último que entrou, se estiver sem internet). */
export function useConta() {
  return useSyncExternalStore(assinar, () => estado)
}

export function useSegurandoEntrada() {
  return useSyncExternalStore(assinar, () => segurando)
}

export function segurarEntrada(valor: boolean) {
  segurando = valor
  ouvintes.forEach((f) => f())
}

/** Sai da conta neste aparelho. Os dados ficam guardados no banco da conta e voltam no próximo login. */
export async function sairDaConta() {
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
  sair()
  location.reload()
}
