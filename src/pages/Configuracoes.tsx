import { Sparkles } from 'lucide-react'
import { useAvisar } from '../components/Avisos'
import { Botao } from '../components/Botao'
import { Cabecalho } from '../components/Cabecalho'
import { Secao } from '../components/Secao'
import { carregarExemplos } from '../db/seed'

export default function Configuracoes() {
  const avisar = useAvisar()

  const carregar = async () => {
    const { criados, atualizados } = await carregarExemplos()
    avisar(`${criados} produto(s) novo(s), ${atualizados} atualizado(s)`)
  }

  return (
    <div className="pb-6">
      <Cabecalho titulo="Configurações" />
      <div className="grid max-w-3xl gap-4 px-4 md:px-6">
        <Secao titulo="Dados de exemplo">
          <p className="text-suave">
            Cadastra produtos típicos de adega e bar para testar. Se rodar de novo, atualiza os mesmos produtos (pelo
            código) em vez de duplicar.
          </p>
          <div>
            <Botao onClick={carregar}>
              <Sparkles size={20} /> Carregar produtos de exemplo
            </Botao>
          </div>
        </Secao>
      </div>
    </div>
  )
}
