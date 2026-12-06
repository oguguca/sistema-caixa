import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** Falso quando o .env.local não foi preenchido: o app avisa em vez de quebrar. */
export const nuvemConfigurada = Boolean(url && chave)

export const supabase = createClient(url ?? 'http://localhost', chave ?? 'sem-chave', {
  auth: {
    // PKCE devolve o login do Google em "?code=", sem disputar o "#/rota" da navegação do app.
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
