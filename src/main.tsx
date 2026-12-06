import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Ao recarregar, o navegador costuma voltar para onde a pessoa estava.
// Aqui o site sempre começa do topo, para a intro e o hero aparecerem do começo.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
// o link do carrinho/menu usa #âncora: tira para o recarregamento não pular para a seção
if (location.hash) history.replaceState(null, '', location.pathname + location.search)
window.scrollTo(0, 0)
// ?rec no link: modo gravação (sem cursor, sem dicas, passeio automático)
if (new URLSearchParams(location.search).has('rec')) document.documentElement.classList.add('rec')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
