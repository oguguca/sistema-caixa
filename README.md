# Sistema de Caixa

Frente de caixa e fechamento de caixa para pequenos comércios: adega, bar, restaurante, lanchonete.

- Rápido no balcão: um toque lança o produto, uma venda em dinheiro fecha em 3 toques.
- Funciona **offline**, sem servidor e sem mensalidade. Os dados ficam no próprio aparelho.
- Pode ser instalado como aplicativo (PWA) no celular, tablet ou computador.
- Visual inspirado nos aplicativos da Apple: navegação em vidro, botões em cápsula e cores que respeitam "Aumentar contraste", "Reduzir transparência" e "Reduzir movimento".
- Tema automático (segue o claro/escuro do aparelho), claro ou escuro, em **Ajustes → Aparência**.

## Funcionalidades

**Caixa (comanda)**
- Botões grandes por categoria, busca por nome ou código e aba "Mais vendidos" (últimos 30 dias).
- Várias comandas abertas ao mesmo tempo (mesa, nome ou número).
- `+` e `−` por item; tocando no item, quantidade direta com atalhos de fardo (6, 12, 15, 24), observação ("sem gelo") e remover.
- Desconto em R$ ou %, acréscimo e botão de taxa de serviço.
- Pagamento em dinheiro, Pix, débito e crédito, inclusive dividido entre formas.
- Troco em letras grandes, botões de cédula (R$ 2 a R$ 200) e "valor exato".
- Divisão da conta entre várias pessoas.
- Botão **Corrigir** logo após a venda: desfaz e devolve os itens para a comanda (ex.: forma de pagamento errada).
- A tela do caixa não apaga sozinha enquanto está aberta; no celular Android, vibra ao lançar.

**Fechamento**
- Abertura com fundo de troco, sangria e suprimento.
- Total vendido, quantidade de vendas, ticket médio e total por forma de pagamento.
- Dinheiro esperado na gaveta = fundo + recebido em dinheiro − trocos − sangrias + suprimentos.
- Conferência do valor contado (sobra/falta) e produtos mais vendidos.
- Lista de vendas do caixa aberto: toque numa venda para corrigir ou cancelar (estorno). Canceladas ficam no histórico e fora dos totais.
- Histórico de fechamentos, com relatório para imprimir ou exportar em CSV.
- **Limpar tudo**: zera vendas, caixas, sangrias/suprimentos e comandas (produtos continuam), com confirmação digitando LIMPAR.

**Lucro e economia**
- Lançamento de compras, inclusive em caixa ou fardo, com frete, gelo e embalagem.
- Custo por unidade calculado e histórico para ver se o custo subiu.
- Calculadora de preço: muda a margem e o preço recalcula, ou muda o preço e a margem recalcula.
- Margem sobre o preço, markup sobre o custo, lucro por unidade e por lote.
- Taxa da maquininha considerada no lucro.
- Sugestões de preço arredondado (R$ 7,50 / R$ 7,90 / R$ 8,00).
- Alerta de cor: vermelho, amarelo ou verde, com limites configuráveis.
- Relatório de lucro bruto por período e por produto.

**Produtos**
- Cadastro com categoria, preço, custo, código e cor do botão.
- Foto do produto: tire na hora pela câmera do celular ou envie uma imagem; ela aparece no botão do caixa para reconhecer o produto de relance.
- Grupo opcional dentro da categoria (ex.: Cervejas → Lata, Long neck, 600ml, Litrão), mostrado separado no caixa.
- Categorias editáveis e reordenáveis, com a ordem dos grupos definida pelo dono.
- Seleção de vários produtos (ou todos) para excluir de uma vez, em **Produtos → Selecionar**.
- Importação e exportação em planilha (CSV) ou JSON.

## Requisitos

- [Node.js](https://nodejs.org) 20 ou superior.

## Instalar e rodar

```bash
npm install
npm run dev
```

Abra o endereço que aparece no terminal (normalmente http://localhost:5173).

O sistema começa vazio, sem nenhum produto: cada usuário cadastra os produtos que vende em **Produtos → Novo produto** ou importa uma planilha em **Produtos → Importar/exportar**. Os dados ficam em cada aparelho, então testes feitos no seu computador não aparecem no aparelho do cliente.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Gera a versão final em `dist/` |
| `npm run preview` | Serve a versão final localmente |
| `npm test` | Roda os testes automatizados |

## Colocar no ar

`npm run build` gera arquivos estáticos na pasta `dist/`. Basta publicá-los em qualquer hospedagem de sites estáticos (Netlify, Vercel, GitHub Pages, Cloudflare Pages...).

Para instalar como aplicativo e funcionar offline, o site precisa estar em **HTTPS** (ou em `localhost`). Depois de aberto uma vez, o sistema continua funcionando sem internet.

## Como usar no dia a dia

1. **Abrir o caixa**: em **Fechamento** (ou no aviso da tela Caixa), informe o fundo de troco.
2. **Lançar**: na tela **Caixa**, toque nos produtos. Use **Nova** para abrir outra comanda e toque no nome para identificar (ex.: "Mesa 5").
3. **Cobrar**: toque em **Cobrar** (ou `F2`). Escolha a forma de pagamento.
   - Em dinheiro, toque nas cédulas recebidas e o troco aparece na hora.
   - Para pagar parte no Pix e parte em dinheiro, use **+ Outra forma**.
4. **Sangria/suprimento**: em **Fechamento**, quando tirar ou colocar dinheiro na gaveta.
5. **Fechar o caixa**: em **Fechamento → Fechar caixa**, conte a gaveta e informe o valor. O sistema mostra a sobra ou falta e abre o relatório.

### Atalhos de teclado (tela do Caixa)

| Tecla | Ação |
| --- | --- |
| `/` | Ir para a busca |
| `Enter` (na busca) | Lança o produto pelo código ou o único resultado |
| `F2` | Cobrar |
| `F4` | Nova comanda |
| `Enter` (no pagamento) | Finalizar a venda |
| `Esc` | Fechar janela / cancelar / limpar busca |

## Importante: onde ficam os dados

Os dados ficam guardados **no navegador de cada aparelho** (IndexedDB). Isso significa:

- O celular e o computador **não compartilham** os dados entre si. Cada aparelho tem o seu caixa.
- Limpar os dados do navegador ou desinstalar o app **apaga tudo**.
- Faça backup com frequência em **Ajustes → Baixar backup** e guarde o arquivo em outro lugar.
- O sistema pede ao navegador para não apagar os dados sozinho e avisa em **Fechamento** quando há vendas sem backup há 3 dias ou mais.
- Para passar os dados para outro aparelho, use **Ajustes → Restaurar backup** nele.

## Planilha de produtos

Em **Produtos → Importar/exportar**, a planilha CSV usa `;` como separador (abre direto no Excel) com as colunas:

```
nome;categoria;grupo;preco;custo;codigo;ativo
Brahma lata 350ml;Cervejas;Lata;6,00;3,80;101;sim
```

Apenas `nome` e `preco` são obrigatórios. Se a coluna `grupo` não existir na planilha, o grupo atual do produto é mantido. Produtos com o mesmo código (ou, sem código, o mesmo nome) são atualizados; os demais são criados.

## Estrutura do projeto

```
src/
├─ components/   Componentes de tela (botões, campos, modais, caixa, fechamento, lucro)
├─ pages/        Telas: Caixa, Produtos, Lucro, Fechamento, Configurações
├─ db/           Banco local (Dexie), modelos de dados, seed e backup
├─ hooks/        Rotas, tema e atalhos de teclado
└─ utils/        Cálculos (comanda, troco, fechamento, precificação, lucro), formatação e CSV
```

Todos os valores em dinheiro são guardados em **centavos (números inteiros)** para evitar erros de arredondamento. Os cálculos ficam em `src/utils` e são cobertos por testes (`npm test`).

## Tecnologias

React, TypeScript, Vite, Tailwind CSS, Dexie (IndexedDB), vite-plugin-pwa e Vitest.
