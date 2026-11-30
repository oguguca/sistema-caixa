import { Sparkles } from 'lucide-react'
import { useAvisar } from '../components/Avisos'
import { Botao } from '../components/Botao'
import { Cabecalho } from '../components/Cabecalho'
import { CampoNumero, Rotulo } from '../components/Campo'
import { Secao } from '../components/Secao'
import { salvarConfig, useConfig } from '../db/config'
import { carregarExemplos } from '../db/seed'

const limitar = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

export default function Configuracoes() {
  const avisar = useAvisar()
  const config = useConfig()

  const carregar = async () => {
    const { criados, atualizados } = await carregarExemplos()
    avisar(`${criados} produto(s) novo(s), ${atualizados} atualizado(s)`)
  }

  return (
    <div className="pb-6">
      <Cabecalho titulo="Configurações" />
      <div className="grid max-w-3xl gap-4 px-4 md:px-6">
        <Secao titulo="Caixa">
          <div className="grid gap-3 sm:grid-cols-2">
            <Rotulo texto="Taxa de serviço" dica="Usada no botão “Serviço” da comanda.">
              <CampoNumero
                valor={config.taxaServico}
                aoMudar={(v) => salvarConfig({ taxaServico: limitar(v, 0, 100) })}
                sufixo="%"
              />
            </Rotulo>
          </div>
        </Secao>

        <Secao titulo="Precificação">
          <div className="grid gap-3 sm:grid-cols-3">
            <Rotulo texto="Margem padrão" dica="Usada para sugerir o preço.">
              <CampoNumero
                valor={config.margemPadrao}
                aoMudar={(v) => salvarConfig({ margemPadrao: limitar(v, 0, 95) })}
                sufixo="%"
              />
            </Rotulo>
            <Rotulo texto="Vermelho abaixo de" dica="Margem baixa.">
              <CampoNumero
                valor={config.margemBaixa}
                aoMudar={(v) => salvarConfig({ margemBaixa: limitar(v, 0, config.margemMedia) })}
                sufixo="%"
              />
            </Rotulo>
            <Rotulo texto="Verde a partir de" dica="Entre os dois fica amarelo.">
              <CampoNumero
                valor={config.margemMedia}
                aoMudar={(v) => salvarConfig({ margemMedia: limitar(v, config.margemBaixa, 100) })}
                sufixo="%"
              />
            </Rotulo>
          </div>
        </Secao>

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
