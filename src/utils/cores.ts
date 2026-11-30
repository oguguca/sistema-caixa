/** Cores dos botões de produto. Todas têm contraste suficiente com texto branco. */
export const CORES = [
  { nome: 'Âmbar', hex: '#b45309' },
  { nome: 'Vermelho', hex: '#b91c1c' },
  { nome: 'Rosa', hex: '#be185d' },
  { nome: 'Roxo', hex: '#7e22ce' },
  { nome: 'Azul', hex: '#1d4ed8' },
  { nome: 'Ciano', hex: '#0e7490' },
  { nome: 'Verde', hex: '#15803d' },
  { nome: 'Oliva', hex: '#4d7c0f' },
  { nome: 'Marrom', hex: '#7c2d12' },
  { nome: 'Cinza', hex: '#4b5563' },
] as const

export const COR_PADRAO = '#4b5563'

/** Cor efetiva do botão: a do produto, senão a da categoria, senão cinza. */
export function corDoProduto(corProduto?: string, corCategoria?: string): string {
  return corProduto ?? corCategoria ?? COR_PADRAO
}
