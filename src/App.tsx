import { Layout } from './components/Layout'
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
  const { tema, alternar } = useTema()
  const Pagina = PAGINAS[rota]
  return (
    <Layout rota={rota} navegar={navegar} tema={tema} alternarTema={alternar}>
      <Pagina />
    </Layout>
  )
}
