import {
  Calculator,
  Cloud,
  CircleDollarSign,
  ClipboardList,
  DatabaseBackup,
  FolderPlus,
  ImagePlus,
  Lock,
  LockOpen,
  MousePointerClick,
  Package,
  Palette,
  Pencil,
  Percent,
  ReceiptText,
  RotateCcw,
  ShoppingCart,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react'
import type { PassoTutorial } from './components/Tutorial'
import type { Rota } from './hooks/useRota'

const B = ({ children }: { children: string }) => <strong>{children}</strong>

/** Textos do tutorial de cada tela. */
export const TUTORIAIS: Record<Rota, { titulo: string; passos: PassoTutorial[] }> = {
  caixa: {
    titulo: 'Como usar o Caixa',
    passos: [
      {
        Icone: LockOpen,
        titulo: 'Abra o caixa',
        texto: (
          <p>
            Antes da primeira venda do dia, abra o caixa informando o dinheiro de troco que está na gaveta. Use o aviso
            amarelo no topo desta tela ou a aba <B>Fechamento</B>.
          </p>
        ),
      },
      {
        Icone: MousePointerClick,
        titulo: 'Lance os produtos',
        texto: (
          <>
            <p>Toque no botão do produto para colocá-lo na comanda. Tocou duas vezes, vão duas unidades.</p>
            <p>
              Use as categorias no topo, a aba <B>Mais vendidos</B> ou a busca por nome ou código.
            </p>
          </>
        ),
      },
      {
        Icone: ReceiptText,
        titulo: 'Comandas e itens',
        texto: (
          <>
            <p>
              <B>+ Nova</B> abre outra comanda (mesa, cliente). Toque no nome da comanda para renomear.
            </p>
            <p>
              Toque num item lançado para mudar a quantidade (atalhos de fardo 6, 12, 15, 24), anotar uma observação ou
              remover.
            </p>
          </>
        ),
      },
      {
        Icone: Percent,
        titulo: 'Desconto e serviço',
        texto: (
          <p>
            Embaixo da comanda, <B>Desconto</B> aplica valor em R$ ou % e <B>Serviço</B> soma a taxa de serviço
            configurada em Ajustes.
          </p>
        ),
      },
      {
        Icone: CircleDollarSign,
        titulo: 'Cobre e dê o troco',
        texto: (
          <>
            <p>
              Toque em <B>Cobrar</B>, escolha Dinheiro, Pix, Débito ou Crédito. No dinheiro, toque nas cédulas recebidas
              e o troco aparece grande. Dá para dividir a conta e misturar formas.
            </p>
            <p>
              Errou a forma de pagamento? Logo após a venda, toque em <B>Corrigir</B>.
            </p>
          </>
        ),
      },
    ],
  },

  produtos: {
    titulo: 'Como cadastrar produtos',
    passos: [
      {
        Icone: FolderPlus,
        titulo: 'Crie as categorias',
        texto: (
          <>
            <p>
              Toque em <B>Categorias</B>, digite o nome (ex.: Cervejas, Porções) e toque em <B>Adicionar</B>.
            </p>
            <p>Na mesma janela você escolhe a cor de cada categoria e muda a ordem com as setas.</p>
          </>
        ),
      },
      {
        Icone: Package,
        titulo: 'Adicione os produtos',
        texto: (
          <>
            <p>
              Toque em <B>Novo produto</B>, preencha o nome, a categoria e o preço de venda, e toque em <B>Salvar</B>.
            </p>
            <p>O custo é opcional, mas com ele o sistema calcula o seu lucro.</p>
          </>
        ),
      },
      {
        Icone: ImagePlus,
        titulo: 'Grupo, foto e cor',
        texto: (
          <>
            <p>
              O <B>Grupo</B> separa produtos dentro da categoria no caixa (ex.: Lata, Long neck, 600ml, Litrão).
            </p>
            <p>
              Coloque uma <B>foto</B> (tirada na hora pelo celular ou enviada) ou escolha uma cor para achar o botão de
              relance.
            </p>
          </>
        ),
      },
      {
        Icone: Pencil,
        titulo: 'Editar e excluir',
        texto: (
          <>
            <p>Toque num produto para mudar preço, foto ou categoria.</p>
            <p>
              Para tirar do caixa sem apagar, desmarque <B>Ativo</B>. Para apagar vários de uma vez, use{' '}
              <B>Selecionar</B>.
            </p>
          </>
        ),
      },
    ],
  },

  lucro: {
    titulo: 'Como acompanhar o lucro',
    passos: [
      {
        Icone: Truck,
        titulo: 'Lance suas compras',
        texto: (
          <p>
            Na aba <B>Compras</B>, toque em <B>Lançar compra</B> e informe o que comprou, inclusive em fardo ou caixa,
            com frete, gelo e embalagem. O sistema calcula o custo de cada unidade e atualiza o custo do produto.
          </p>
        ),
      },
      {
        Icone: Calculator,
        titulo: 'Defina o preço certo',
        texto: (
          <>
            <p>
              Na aba <B>Precificação</B>, escolha o produto. Mude a margem e o preço se ajusta, ou mude o preço e veja a
              margem. A cor avisa se a margem está baixa.
            </p>
            <p>
              Gostou do preço? Toque em <B>Aplicar</B> para gravar no produto.
            </p>
          </>
        ),
      },
      {
        Icone: TrendingUp,
        titulo: 'Veja o lucro bruto',
        texto: (
          <p>
            A aba <B>Lucro bruto</B> mostra quanto você vendeu, quanto custou e quanto sobrou, por período (hoje,
            semana, mês) e por produto.
          </p>
        ),
      },
    ],
  },

  fechamento: {
    titulo: 'Como fechar o caixa',
    passos: [
      {
        Icone: LockOpen,
        titulo: 'Abra o caixa',
        texto: (
          <p>
            Toque em <B>Abrir caixa</B> e informe o fundo de troco que está na gaveta no começo do dia.
          </p>
        ),
      },
      {
        Icone: Wallet,
        titulo: 'Sangria e suprimento',
        texto: (
          <p>
            Tirou dinheiro da gaveta (pagar fornecedor, depositar)? Registre uma <B>Sangria</B>. Colocou dinheiro? Um{' '}
            <B>Suprimento</B>. Assim a conta da gaveta bate.
          </p>
        ),
      },
      {
        Icone: RotateCcw,
        titulo: 'Corrija vendas',
        texto: (
          <p>
            Em <B>Vendas deste caixa</B>, toque numa venda para corrigir a forma de pagamento ou cancelar. Vendas
            canceladas saem dos totais.
          </p>
        ),
      },
      {
        Icone: Lock,
        titulo: 'Feche o caixa',
        texto: (
          <p>
            No fim do dia, toque em <B>Fechar caixa</B>, conte o dinheiro da gaveta e informe o valor. O sistema mostra
            se sobrou ou faltou e abre o relatório para imprimir.
          </p>
        ),
      },
      {
        Icone: DatabaseBackup,
        titulo: 'Seus dados estão seguros',
        texto: (
          <p>
            Tudo fica salvo na sua conta, na nuvem. Sem internet, as vendas ficam guardadas no aparelho e sobem quando a
            conexão voltar. Se quiser uma cópia extra em arquivo, use <B>Baixar backup</B> em Ajustes.
          </p>
        ),
      },
    ],
  },

  configuracoes: {
    titulo: 'Ajustes do sistema',
    passos: [
      {
        Icone: Cloud,
        titulo: 'Sua conta',
        texto: (
          <p>
            Tudo o que você faz fica salvo na sua conta e aparece em qualquer aparelho em que você entrar. Sem internet
            o caixa continua funcionando e envia tudo quando a conexão voltar.
          </p>
        ),
      },
      {
        Icone: DatabaseBackup,
        titulo: 'Backup',
        texto: (
          <p>
            <B>Baixar backup</B> salva tudo num arquivo. Em outro aparelho (ou se perder os dados), use{' '}
            <B>Restaurar backup</B> com esse arquivo.
          </p>
        ),
      },
      {
        Icone: ShoppingCart,
        titulo: 'Caixa e precificação',
        texto: (
          <p>
            Defina a taxa de serviço usada no botão Serviço do caixa, a margem padrão e os limites que deixam a margem
            vermelha ou amarela.
          </p>
        ),
      },
      {
        Icone: Palette,
        titulo: 'Aparência',
        texto: (
          <p>
            Escolha tema <B>Automático</B> (segue o aparelho), <B>Claro</B> ou <B>Escuro</B>. Aqui também dá para rever
            os tutoriais.
          </p>
        ),
      },
      {
        Icone: ClipboardList,
        titulo: 'Atalhos de teclado',
        texto: (
          <p>
            No computador: <B>/</B> busca, <B>F2</B> cobra, <B>F4</B> abre nova comanda e <B>Esc</B> fecha janelas.
          </p>
        ),
      },
    ],
  },
}
