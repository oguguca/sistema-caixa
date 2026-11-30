import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { AvisosProvider } from './components/Avisos'
import { ConfirmacaoProvider } from './components/Confirmacao'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AvisosProvider>
      <ConfirmacaoProvider>
        <App />
      </ConfirmacaoProvider>
    </AvisosProvider>
  </StrictMode>,
)
