/** Lado, em pixels, da foto quadrada guardada para cada produto. */
export const LADO_FOTO = 360

export interface Recorte {
  /** Canto superior esquerdo do quadrado na imagem original. */
  x: number
  y: number
  /** Lado do quadrado na imagem original. */
  lado: number
}

/** Quadrado central da imagem: corta as sobras do lado maior para a foto encher o botão. */
export function calcularRecorte(largura: number, altura: number): Recorte {
  const lado = Math.min(largura, altura)
  return { x: Math.round((largura - lado) / 2), y: Math.round((altura - lado) / 2), lado }
}

/**
 * Lê a foto (câmera ou arquivo), recorta o quadrado central e reduz para LADO_FOTO.
 * Devolve um data URL pequeno (normalmente 15 a 40 KB), guardado no próprio produto
 * para funcionar offline e entrar no backup sem passos extras.
 */
export async function prepararFoto(arquivo: Blob): Promise<string> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem.')
  let bitmap: ImageBitmap
  try {
    // 'from-image' respeita a rotação gravada pela câmera do celular.
    bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Não foi possível abrir esta imagem. Tente outra foto.')
  }
  const { x, y, lado } = calcularRecorte(bitmap.width, bitmap.height)
  const destino = Math.min(LADO_FOTO, lado)
  const canvas = document.createElement('canvas')
  canvas.width = destino
  canvas.height = destino
  const contexto = canvas.getContext('2d')
  if (!contexto) throw new Error('Este navegador não consegue processar imagens.')
  contexto.imageSmoothingQuality = 'high'
  contexto.drawImage(bitmap, x, y, lado, lado, 0, 0, destino, destino)
  bitmap.close()

  // WebP é menor; navegadores que não geram WebP devolvem PNG, então caímos para JPEG.
  const webp = canvas.toDataURL('image/webp', 0.8)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82)
}
