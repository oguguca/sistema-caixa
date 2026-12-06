/**
 * Modelos de dados do sistema.
 * Todos os valores monetários são inteiros em centavos (ex.: R$ 12,50 = 1250).
 * Datas são timestamps em milissegundos (Date.now()).
 */

export interface Categoria {
  id?: number
  nome: string
  ordem: number
  cor?: string
  /** Ordem dos grupos no caixa (ex.: ["Lata", "Long neck", "600ml", "Litrão"]). */
  ordemGrupos?: string[]
}

export interface Produto {
  id?: number
  nome: string
  categoriaId: number
  /** Subdivisão dentro da categoria no caixa (ex.: "Lata", "Long neck", "600ml"). */
  grupo?: string
  /** Preço de venda em centavos. */
  preco: number
  /** Custo unitário em centavos. */
  custo: number
  /** Código ou atalho para busca rápida (opcional). */
  codigo?: string
  /** Cor do botão na tela do caixa. */
  cor?: string
  /** Foto quadrada pequena (data URL) mostrada no botão do caixa. */
  foto?: string
  ativo: boolean
  criadoEm: number
}

/** Produto no formato de importação/exportação (categoria pelo nome). */
export interface LinhaProduto {
  nome: string
  categoria: string
  /** undefined = não informado (mantém o atual); '' = sem grupo. */
  grupo?: string
  preco: number
  custo: number
  codigo?: string
  cor?: string
  ativo: boolean
}

/** Desconto ou acréscimo: valor fixo em centavos ou percentual (ex.: 10 = 10%). */
export interface Ajuste {
  tipo: 'valor' | 'percentual'
  valor: number
}

/** Item lançado numa comanda. Nome, preço e custo são copiados do produto no momento do lançamento. */
export interface ItemComanda {
  uid: string
  produtoId: number
  nome: string
  preco: number
  custo: number
  quantidade: number
  observacao?: string
}

export interface Comanda {
  id?: number
  /** Mesa, nome do cliente ou número. */
  identificacao: string
  itens: ItemComanda[]
  desconto?: Ajuste
  acrescimo?: Ajuste
  abertaEm: number
}

export type FormaPagamento = 'dinheiro' | 'pix' | 'debito' | 'credito'

export interface Pagamento {
  forma: FormaPagamento
  /** Parte do total paga nesta forma, em centavos. */
  valor: number
}

export interface Venda {
  id?: number
  caixaId: number
  identificacao: string
  itens: ItemComanda[]
  subtotal: number
  desconto: number
  acrescimo: number
  total: number
  pagamentos: Pagamento[]
  /** Valor em dinheiro entregue pelo cliente (0 se não pagou em dinheiro). */
  recebidoDinheiro: number
  troco: number
  criadaEm: number
  /** Preenchido quando a venda é cancelada (estorno). Vendas canceladas ficam fora de todos os totais. */
  canceladaEm?: number
}

export interface Caixa {
  id?: number
  status: 'aberto' | 'fechado'
  abertoEm: number
  /** Fundo de troco informado na abertura, em centavos. */
  fundoInicial: number
  fechadoEm?: number
  /** Dinheiro contado na gaveta no fechamento. */
  valorContado?: number
  /** Dinheiro esperado calculado no fechamento. */
  valorEsperado?: number
  /** Total vendido, gravado no fechamento para listar o histórico rápido. */
  totalVendido?: number
}

export interface Movimento {
  id?: number
  caixaId: number
  tipo: 'sangria' | 'suprimento'
  valor: number
  motivo?: string
  criadoEm: number
}

export interface Compra {
  id?: number
  produtoId: number
  fornecedor?: string
  data: number
  /** Quantidade de embalagens compradas (caixas, fardos ou unidades). */
  quantidadeEmbalagens: number
  /** Unidades em cada embalagem (1 se comprou avulso). */
  unidadesPorEmbalagem: number
  /** Valor pago pelos produtos, sem custos extras. */
  valorPago: number
  frete: number
  gelo: number
  embalagem: number
  /** Taxa da maquininha em percentual (ex.: 3.5). */
  taxaMaquininha: number
  /** Custo unitário calculado, em centavos. */
  custoUnitario: number
}

export interface Configuracoes {
  /** Margem padrão sobre o preço de venda, em % (usada na sugestão de preço). */
  margemPadrao: number
  /** Abaixo deste valor a margem é exibida em vermelho. */
  margemBaixa: number
  /** Abaixo deste valor (e acima da baixa) a margem é exibida em amarelo. */
  margemMedia: number
  /** Taxa de serviço padrão em %. */
  taxaServico: number
  /** 'sistema' segue a aparência escolhida no aparelho. */
  tema: 'sistema' | 'escuro' | 'claro'
}

export const CONFIG_PADRAO: Configuracoes = {
  margemPadrao: 40,
  margemBaixa: 20,
  margemMedia: 35,
  taxaServico: 10,
  tema: 'sistema',
}
