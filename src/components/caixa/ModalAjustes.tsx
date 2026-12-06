import { useState } from 'react'
import { definirAjustes } from '../../db/comandas'
import type { Ajuste, Comanda } from '../../db/tipos'
import { calcularTotais } from '../../utils/comanda'
import { formatarMoeda } from '../../utils/dinheiro'
import { Botao } from '../Botao'
import { CampoMoeda, CampoNumero } from '../Campo'
import { Modal } from '../Modal'

interface Props {
  comanda: Comanda
  aoFechar: () => void
}

/** Desconto e acréscimo da comanda, em R$ ou %. */
export function ModalAjustes({ comanda, aoFechar }: Props) {
  const [desconto, setDesconto] = useState<Ajuste>(comanda.desconto ?? { tipo: 'valor', valor: 0 })
  const [acrescimo, setAcrescimo] = useState<Ajuste>(comanda.acrescimo ?? { tipo: 'percentual', valor: 0 })

  const limpar = (a: Ajuste) => (a.valor > 0 ? a : undefined)
  const previa = calcularTotais(comanda.itens, limpar(desconto), limpar(acrescimo))

  const salvar = async () => {
    await definirAjustes(comanda.id!, { desconto: limpar(desconto), acrescimo: limpar(acrescimo) })
    aoFechar()
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Desconto e acréscimo"
      largura="max-w-md"
      rodape={
        <>
          <Botao
            variante="fantasma"
            className="mr-auto"
            onClick={() => {
              setDesconto({ tipo: 'valor', valor: 0 })
              setAcrescimo({ tipo: 'percentual', valor: 0 })
            }}
          >
            Zerar
          </Botao>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" type="submit" form="form-ajustes">
            Aplicar
          </Botao>
        </>
      }
    >
      <form
        id="form-ajustes"
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          salvar()
        }}
      >
        <EditorAjuste titulo="Desconto" ajuste={desconto} aoMudar={setDesconto} />
        <EditorAjuste titulo="Acréscimo (ex.: taxa de serviço)" ajuste={acrescimo} aoMudar={setAcrescimo} />

        <dl className="num grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 rounded-2xl bg-superficie-2 p-4">
          <dt className="text-suave">Subtotal</dt>
          <dd className="text-right">{formatarMoeda(previa.subtotal)}</dd>
          <dt className="text-suave">Desconto</dt>
          <dd className="text-right text-sucesso">− {formatarMoeda(previa.desconto)}</dd>
          <dt className="text-suave">Acréscimo</dt>
          <dd className="text-right">+ {formatarMoeda(previa.acrescimo)}</dd>
          <dt className="text-lg font-bold">Total</dt>
          <dd className="text-right text-2xl font-black text-tinta">{formatarMoeda(previa.total)}</dd>
        </dl>
      </form>
    </Modal>
  )
}

function EditorAjuste({ titulo, ajuste, aoMudar }: { titulo: string; ajuste: Ajuste; aoMudar: (a: Ajuste) => void }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-sm font-semibold text-suave">{titulo}</legend>
      <div className="flex gap-2">
        <div className="flex shrink-0 gap-1 rounded-full bg-preenchimento p-1">
          {(['valor', 'percentual'] as const).map((tipo) => (
            <button
              key={tipo}
              type="button"
              onClick={() => aoMudar({ tipo, valor: 0 })}
              className={`min-h-10 w-12 rounded-full text-lg font-bold ${ajuste.tipo === tipo ? 'bg-superficie text-texto shadow-cartao dark:bg-[#636366]' : 'text-suave'}`}
            >
              {tipo === 'valor' ? 'R$' : '%'}
            </button>
          ))}
        </div>
        <div className="flex-1">
          {ajuste.tipo === 'valor' ? (
            <CampoMoeda valor={ajuste.valor} aoMudar={(valor) => aoMudar({ tipo: 'valor', valor })} aria-label={titulo} />
          ) : (
            <CampoNumero
              valor={ajuste.valor}
              aoMudar={(valor) => aoMudar({ tipo: 'percentual', valor: Math.min(Math.max(valor, 0), 100) })}
              sufixo="%"
              aria-label={titulo}
            />
          )}
        </div>
      </div>
    </fieldset>
  )
}
