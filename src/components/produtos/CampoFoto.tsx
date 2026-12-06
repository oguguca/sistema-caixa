import { useRef, useState } from 'react'
import { Camera, ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { prepararFoto } from '../../utils/imagem'
import { Botao } from '../Botao'

interface Props {
  valor?: string
  aoMudar: (foto: string | undefined) => void
  /** Cor mostrada quando ainda não há foto. */
  cor: string
  aoErro: (mensagem: string) => void
}

/** Em telas de toque (celular/tablet) oferecemos abrir a câmera direto. */
const temToque = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

/** Foto do produto: tirar na hora com a câmera do celular ou escolher uma imagem do aparelho. */
export function CampoFoto({ valor, aoMudar, cor, aoErro }: Props) {
  const camera = useRef<HTMLInputElement>(null)
  const galeria = useRef<HTMLInputElement>(null)
  const [processando, setProcessando] = useState(false)

  const receber = async (arquivo?: File) => {
    if (!arquivo) return
    setProcessando(true)
    try {
      aoMudar(await prepararFoto(arquivo))
    } catch (falha) {
      aoErro((falha as Error).message)
    } finally {
      setProcessando(false)
    }
  }

  const entrada = (ref: typeof camera, captura: boolean) => (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      capture={captura ? 'environment' : undefined}
      className="hidden"
      onChange={(e) => {
        receber(e.target.files?.[0])
        e.target.value = ''
      }}
    />
  )

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[22px]"
        style={{ backgroundColor: cor }}
      >
        {valor ? (
          <img src={valor} alt="Foto do produto" className="h-full w-full object-cover" />
        ) : (
          <Camera size={28} className="text-white/80" aria-hidden />
        )}
        {processando && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
            <Loader2 size={28} className="motion-safe:animate-spin" aria-label="Processando foto" />
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {temToque() && (
          <Botao tamanho="sm" onClick={() => camera.current?.click()} disabled={processando}>
            <Camera size={18} /> Tirar foto
          </Botao>
        )}
        <Botao tamanho="sm" onClick={() => galeria.current?.click()} disabled={processando}>
          <ImagePlus size={18} /> {valor ? 'Trocar imagem' : 'Enviar imagem'}
        </Botao>
        {valor && (
          <Botao tamanho="sm" variante="fantasma" className="text-perigo" onClick={() => aoMudar(undefined)}>
            <Trash2 size={18} /> Remover
          </Botao>
        )}
      </div>
      {entrada(camera, true)}
      {entrada(galeria, false)}
    </div>
  )
}
