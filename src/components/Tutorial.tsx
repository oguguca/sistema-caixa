import { createContext, useContext, useState, type ReactNode } from 'react'
import { CircleHelp, type LucideIcon } from 'lucide-react'
import type { Rota } from '../hooks/useRota'
import { Botao } from './Botao'
import { Modal } from './Modal'
import { useConta } from '../nuvem/conta'
import { TUTORIAIS } from '../tutoriais'

export interface PassoTutorial {
  Icone: LucideIcon
  titulo: string
  texto: ReactNode
}

/** A marca de "já visto" é por conta: quem cria uma conta nova vê os tutoriais, mesmo num aparelho já usado. */
const chave = (conta: string, tela: Rota) => `tutorialVisto:${conta}:${tela}`

/** Esquece quais tutoriais já foram vistos: eles voltam a abrir na próxima visita a cada tela. */
export function reverTutoriais() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith('tutorialVisto:'))
    .forEach((k) => localStorage.removeItem(k))
}

/** Controla o tutorial de uma tela: abre sozinho na primeira visita e pode ser reaberto pelo botão "?". */
function useTutorial(tela: Rota) {
  const conta = useConta()
  const id = !conta.carregando && conta.usuario ? conta.usuario.id : 'sem-conta'
  const [aberto, setAberto] = useState(() => !localStorage.getItem(chave(id, tela)))
  return {
    aberto,
    abrir: () => setAberto(true),
    fechar: () => {
      localStorage.setItem(chave(id, tela), '1')
      setAberto(false)
    },
  }
}

const AbrirAjuda = createContext<(() => void) | null>(null)

/** Mostra o tutorial da tela na primeira visita e libera o botão "?" para os componentes dentro dela. */
export function TutorialDaTela({ tela, children }: { tela: Rota; children: ReactNode }) {
  const { aberto, abrir, fechar } = useTutorial(tela)
  const { titulo, passos } = TUTORIAIS[tela]
  return (
    <AbrirAjuda.Provider value={abrir}>
      {children}
      {aberto && <Tutorial titulo={titulo} passos={passos} aoFechar={fechar} />}
    </AbrirAjuda.Provider>
  )
}

/** Botão redondo "?" que reabre o tutorial da tela atual. */
export function BotaoAjuda() {
  const onClick = useContext(AbrirAjuda)
  if (!onClick) return null
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Como usar esta tela"
      title="Como usar esta tela"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-preenchimento text-suave transition-colors hover:text-texto"
    >
      <CircleHelp size={22} />
    </button>
  )
}

/** Janela de tutorial em etapas, com avançar, voltar e pular. */
export function Tutorial({
  titulo,
  passos,
  aoFechar,
}: {
  titulo: string
  passos: PassoTutorial[]
  aoFechar: () => void
}) {
  const [indice, setIndice] = useState(0)
  const passo = passos[indice]
  const ultimo = indice === passos.length - 1
  const { Icone } = passo

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={titulo}
      largura="max-w-md"
      rodape={
        <>
          {!ultimo && (
            <Botao variante="fantasma" className="mr-auto text-suave" onClick={aoFechar}>
              Pular
            </Botao>
          )}
          {indice > 0 && <Botao onClick={() => setIndice(indice - 1)}>Voltar</Botao>}
          <Botao variante="primario" onClick={() => (ultimo ? aoFechar() : setIndice(indice + 1))} data-autofocus>
            {ultimo ? 'Entendi' : 'Próximo'}
          </Botao>
        </>
      }
    >
      <div className="grid justify-items-center gap-3 py-2 text-center" aria-live="polite">
        <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-destaque/15 text-tinta">
          <Icone size={32} aria-hidden />
        </span>
        <p className="text-sm font-semibold text-suave">
          Passo {indice + 1} de {passos.length}
        </p>
        <h3 className="text-xl font-semibold">{passo.titulo}</h3>
        <div className="grid gap-2 text-left text-base leading-relaxed text-texto">{passo.texto}</div>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {passos.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${i === indice ? 'w-6 bg-tinta' : 'w-2 bg-preenchimento'}`}
            />
          ))}
        </div>
      </div>
    </Modal>
  )
}
