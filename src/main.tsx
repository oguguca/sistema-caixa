import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { AvisosProvider } from './components/Avisos'
import { ConfirmacaoProvider } from './components/Confirmacao'
import { protegerArmazenamento } from './db/backupLocal'
import './index.css'

// Pede ao navegador para não apagar os dados do caixa quando faltar espaço no aparelho.
protegerArmazenamento()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AvisosProvider>
      <ConfirmacaoProvider>
        <App />
      </ConfirmacaoProvider>
    </AvisosProvider>
  </StrictMode>,
)
