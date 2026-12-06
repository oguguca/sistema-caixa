import type { LinhaEnvio, LinhaRemota, Remoto } from '../sync/sincronizar'
import { supabase } from './supabase'

/** Tamanho máximo aproximado de cada envio (fotos de produto pesam). */
const LIMITE_BYTES = 900_000

function emLotes(linhas: LinhaEnvio[]): LinhaEnvio[][] {
  const lotes: LinhaEnvio[][] = []
  let atual: LinhaEnvio[] = []
  let bytes = 0
  for (const linha of linhas) {
    const tamanho = JSON.stringify(linha).length
    if (atual.length > 0 && (bytes + tamanho > LIMITE_BYTES || atual.length >= 500)) {
      lotes.push(atual)
      atual = []
      bytes = 0
    }
    atual.push(linha)
    bytes += tamanho
  }
  if (atual.length > 0) lotes.push(atual)
  return lotes
}

/** Tabela "registros" do Supabase, sempre filtrada pelo usuário logado (a regra do banco garante o mesmo). */
export function remotoSupabase(usuarioId: string): Remoto {
  return {
    async enviar(linhas) {
      for (const lote of emLotes(linhas)) {
        const { error } = await supabase.from('registros').upsert(
          lote.map((l) => ({ ...l, usuario_id: usuarioId })),
          { onConflict: 'usuario_id,tabela,id' },
        )
        if (error) throw new Error(error.message)
      }
    },
    async buscar(desde, limite) {
      let consulta = supabase
        .from('registros')
        .select('tabela,id,dados,excluido,atualizado_em')
        .eq('usuario_id', usuarioId)
        .order('atualizado_em', { ascending: true })
        .limit(limite)
      if (desde) consulta = consulta.gte('atualizado_em', desde)
      const { data, error } = await consulta
      if (error) throw new Error(error.message)
      return (data ?? []) as LinhaRemota[]
    },
    async contar() {
      const { count, error } = await supabase
        .from('registros')
        .select('id', { count: 'exact', head: true })
        .eq('usuario_id', usuarioId)
        .eq('excluido', false)
      if (error) throw new Error(error.message)
      return count ?? 0
    },
  }
}
