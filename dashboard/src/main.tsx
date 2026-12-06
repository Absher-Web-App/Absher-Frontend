import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Must run before anything renders: it sets the language, <html lang/dir> and the tab title.
import './i18n'
import App from './App.tsx'
import { applyBrandCssVariables } from './theme/brand'

applyBrandCssVariables()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
