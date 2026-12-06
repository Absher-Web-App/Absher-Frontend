import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ command, mode }) => {
  const { VITE_DASHBOARD_DEMO } = loadEnv(mode, process.cwd(), 'VITE_DASHBOARD_DEMO')
  return {
    plugins: [react()],
    define: {
      __DASHBOARD_DEMO__: VITE_DASHBOARD_DEMO === 'true' && (command === 'serve' || mode === 'demo'),
    },
    
  }
})
