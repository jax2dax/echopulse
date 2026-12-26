import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import Viewer from './evalViewer.tsx'

// one index.html, two pages: /eval shows the eval viewer, everything else the app
const page = location.pathname === '/eval' ? <Viewer /> : <App />

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {page}
  </StrictMode>,
)
