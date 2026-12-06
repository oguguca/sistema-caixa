# Sistema de Caixa

Frente de caixa e fechamento de caixa para pequenos comércios: adega, bar, restaurante, lanchonete.

- Rápido no balcão: um toque lança o produto, uma venda em dinheiro fecha em 3 toques.
- Cada comércio entra com a **própria conta** (Google ou e-mail) e os dados ficam salvos na nuvem, separados por conta.
- Funciona **offline**: vende sem internet e envia tudo para a nuvem quando a conexão volta.
- Pensado para o balcão e para o celular: telas aproveitam monitores largos e cabem numa mão.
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

**Conta e nuvem**
- Entrar com Google ou com e-mail e senha. No cadastro por e-mail chega um código de 6 dígitos para ativar a conta.
- Esqueceu a senha: um código chega no e-mail e a senha nova é criada na hora.
- Cada conta tem os próprios produtos, vendas e caixas. Um comércio nunca vê os dados de outro.
- Os dados ficam no aparelho e na nuvem. Entrando com a mesma conta em outro aparelho, tudo aparece lá.
- Sem internet o caixa continua funcionando; as alterações esperam e sobem sozinhas quando a conexão volta.
- O estado da sincronização aparece na barra lateral e em **Ajustes → Conta** ("Tudo salvo na nuvem", "Sem internet"...).

**Tutorial**
- Na primeira vez que cada aba é aberta, um passo a passo explica como usá-la (ex.: em Produtos, como criar categorias e cadastrar produtos).
- O botão **?** no topo de cada tela reabre o tutorial; em **Ajustes → Tutoriais** dá para mostrar todos de novo.

## Requisitos

- [Node.js](https://nodejs.org) 20 ou superior.
- Um projeto no [Supabase](https://supabase.com) (o plano gratuito basta) para login e nuvem.

## Instalar e rodar

```bash
npm install
npm run dev
```

Abra o endereço que aparece no terminal (normalmente http://localhost:5173).

O sistema começa vazio, sem nenhum produto: cada usuário cria a conta e cadastra os produtos que vende em **Produtos → Novo produto**, guiado pelo tutorial da tela. Os testes feitos na sua conta não aparecem na conta do cliente.

### Configurar o Supabase (login e nuvem)

1. Crie um projeto no Supabase.
2. Em **SQL Editor**, rode o conteúdo de [`supabase/schema.sql`](supabase/schema.sql). Ele cria a tabela `registros` e as regras que deixam cada conta ver só os próprios dados.
3. Copie `.env.example` para `.env.local` e preencha com a **Project URL** e a **Publishable key** (em **Project Settings → API Keys**).
4. Em **Authentication → Sign In / Providers**, deixe o **Email** ativo com confirmação de e-mail. Para o código de 6 dígitos, use `{{ .Token }}` nos modelos de e-mail **Confirm signup** e **Reset password**.
5. Para entrar com Google, crie um cliente OAuth no Google Cloud e cole o Client ID e o Client Secret em **Authentication → Sign In / Providers → Google**.
6. Para enviar e-mails sem o limite do Supabase, configure um SMTP próprio em **Authentication → Emails → SMTP Settings**.

> **Nunca** coloque no código ou no `.env.local` a Secret key (service_role), a senha do banco, o Client Secret do Google ou a senha do SMTP. O app só precisa da URL e da Publishable key; quem protege os dados são as regras do `schema.sql`.

Reinicie o `npm run dev` depois de mudar o `.env.local`.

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

Antes de publicar:

- Cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` nas variáveis de ambiente da hospedagem (elas entram no build).
- No Supabase, em **Authentication → URL Configuration**, coloque o endereço do site em **Site URL** e em **Redirect URLs**.
- No Google Cloud, adicione o endereço do site em **Origens JavaScript autorizadas** do cliente OAuth.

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

Os dados ficam em dois lugares: **no navegador do aparelho** (IndexedDB, um banco por conta) e **na nuvem** (Supabase). Isso significa:

- O caixa abre e vende mesmo sem internet. O que foi feito offline sobe para a nuvem quando a conexão volta.
- Celular e computador **compartilham** os dados quando entram com a mesma conta.
- Se duas pessoas alterarem o mesmo registro ao mesmo tempo, vale a última alteração enviada.
- Limpar os dados do navegador apaga só o que ainda **não** chegou à nuvem. O resto volta no próximo login.
- Sair da conta não apaga nada: as alterações pendentes ficam guardadas no aparelho e sobem no próximo login.
- Quem já usava o sistema antes do login é convidado, no primeiro acesso, a levar os dados do aparelho para a conta.
- O backup em arquivo continua em **Ajustes → Baixar backup**. O aviso em **Fechamento** só aparece se houver vendas que ainda não chegaram à nuvem.

## Estrutura do projeto

```
src/
├─ components/   Componentes de tela (botões, campos, modais, caixa, fechamento, lucro)
├─ pages/        Telas: Caixa, Produtos, Lucro, Fechamento, Configurações
├─ db/           Banco local (Dexie), modelos de dados, seed e backup
├─ nuvem/        Supabase: login, conta aberta e sincronização em segundo plano
├─ sync/         Regras da sincronização (o que enviar, receber e excluir), com testes
├─ hooks/        Rotas, tema e atalhos de teclado
└─ utils/        Cálculos (comanda, troco, fechamento, precificação, lucro), formatação e CSV do relatório
supabase/
└─ schema.sql    Tabela da nuvem e regras de acesso por conta
```

Todos os valores em dinheiro são guardados em **centavos (números inteiros)** para evitar erros de arredondamento. Os cálculos ficam em `src/utils` e são cobertos por testes (`npm test`).

## Tecnologias

React, TypeScript, Vite, Tailwind CSS, Dexie (IndexedDB), Supabase (login e nuvem), vite-plugin-pwa e Vitest.
