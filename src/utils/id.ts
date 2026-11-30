/**
 * Gera um identificador único curto.
 * Não usa crypto.randomUUID porque ele não existe quando o sistema é aberto
 * por IP na rede local sem HTTPS (ex.: tablet acessando o PC do caixa).
 */
export function gerarId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}
