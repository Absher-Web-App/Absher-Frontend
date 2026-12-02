import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyBrandCssVariables } from './theme/brand'

// The whole dashboard is Arabic and right-to-left.
document.documentElement.lang = 'ar'
document.documentElement.dir = 'rtl'
document.title = 'لوحة تحكم أبشر'
applyBrandCssVariables()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
