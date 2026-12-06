import { Layout } from './components/Layout'
import { TutorialDaTela } from './components/Tutorial'
import { useRota } from './hooks/useRota'
import { useTema } from './hooks/useTema'
import Caixa from './pages/Caixa'
import Configuracoes from './pages/Configuracoes'
import Fechamento from './pages/Fechamento'
import Lucro from './pages/Lucro'
import Produtos from './pages/Produtos'

const PAGINAS = {
  caixa: Caixa,
  produtos: Produtos,
  lucro: Lucro,
  fechamento: Fechamento,
  configuracoes: Configuracoes,
}

export default function App() {
  const { rota, navegar } = useRota()
  useTema()
  const Pagina = PAGINAS[rota]
  return (
    <Layout rota={rota} navegar={navegar}>
      <TutorialDaTela key={rota} tela={rota}>
        <Pagina />
      </TutorialDaTela>
    </Layout>
  )
}
