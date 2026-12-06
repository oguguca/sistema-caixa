import type { DadosCaixa } from '../db/caixa'
import { escapar } from './csv'
import { formatarDataHora, formatarHora } from './data'
import { formatarValor } from './dinheiro'
import { calcularFechamento, conferir } from './fechamento'
import { ROTULO_FORMA } from './pagamento'

/** Gera o relatório do caixa em CSV (abre no Excel), com resumo, produtos, movimentos e vendas. */
export function relatorioCaixaCsv({ caixa, vendas, movimentos }: DadosCaixa): string {
  const r = calcularFechamento(caixa, vendas, movimentos)
  const linhas: string[][] = []
  const add = (...valores: (string | number)[]) => linhas.push(valores.map(String))

  add('Relatório de caixa')
  add('Abertura', formatarDataHora(caixa.abertoEm))
  add('Fechamento', caixa.fechadoEm ? formatarDataHora(caixa.fechadoEm) : 'em aberto')
  add()
  add('Resumo', 'Valor (R$)')
  add('Total vendido', formatarValor(r.totalVendido))
  add('Quantidade de vendas', r.quantidadeVendas)
  add('Ticket médio', formatarValor(r.ticketMedio))
  add('Descontos', formatarValor(r.descontos))
  add('Acréscimos', formatarValor(r.acrescimos))
  if (r.quantidadeCanceladas > 0) {
    add(`Vendas canceladas (${r.quantidadeCanceladas}), fora do total`, formatarValor(r.totalCancelado))
  }
  add()
  add('Forma de pagamento', 'Valor (R$)')
  for (const [forma, valor] of Object.entries(r.porForma)) add(ROTULO_FORMA[forma as keyof typeof ROTULO_FORMA], formatarValor(valor))
  add()
  add('Gaveta', 'Valor (R$)')
  add('Fundo inicial', formatarValor(r.fundoInicial))
  add('Recebido em dinheiro', formatarValor(r.recebidoDinheiro))
  add('Trocos', formatarValor(-r.trocos))
  add('Sangrias', formatarValor(-r.sangrias))
  add('Suprimentos', formatarValor(r.suprimentos))
  add('Dinheiro esperado', formatarValor(r.dinheiroEsperado))
  if (caixa.valorContado !== undefined) {
    const c = conferir(caixa.valorContado, caixa.valorEsperado ?? r.dinheiroEsperado)
    add('Dinheiro contado', formatarValor(caixa.valorContado))
    add('Diferença', formatarValor(c.diferenca), c.situacao)
  }
  add()
  add('Produto', 'Quantidade', 'Total (R$)')
  for (const p of r.maisVendidos) add(p.nome, p.quantidade, formatarValor(p.total))
  add()
  add('Movimentação', 'Hora', 'Valor (R$)', 'Motivo')
  for (const m of movimentos) add(m.tipo, formatarHora(m.criadoEm), formatarValor(m.valor), m.motivo ?? '')
  add()
  add('Hora', 'Comanda', 'Itens', 'Total (R$)', 'Pagamento', 'Troco (R$)', 'Situação')
  for (const v of vendas) {
    add(
      formatarHora(v.criadaEm),
      v.identificacao,
      v.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(', '),
      formatarValor(v.total),
      v.pagamentos.map((p) => `${ROTULO_FORMA[p.forma]} ${formatarValor(p.valor)}`).join(' + '),
      formatarValor(v.troco),
      v.canceladaEm ? 'Cancelada' : 'OK',
    )
  }

  return '﻿' + linhas.map((l) => l.map((v) => escapar(v)).join(';')).join('\r\n') + '\r\n'
}
