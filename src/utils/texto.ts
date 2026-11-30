/** Remove acentos, espaços extras e deixa minúsculo. Usado em buscas e comparações. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

/** Verifica se todas as palavras da busca aparecem no texto (ignora acentos e ordem). */
export function combinaBusca(texto: string, busca: string): boolean {
  const alvo = normalizar(texto)
  return normalizar(busca)
    .split(' ')
    .every((palavra) => alvo.includes(palavra))
}
