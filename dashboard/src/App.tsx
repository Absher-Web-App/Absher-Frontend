import { CssBaseline, ThemeProvider } from '@mui/material'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { queryClient } from './api/queryClient'
import { AuthProvider } from './auth/AuthProvider'
import { router } from './router/routes'
import { RtlProvider } from './theme/RtlProvider'
import { theme } from './theme/theme'

export default function App() {
  return (
    <RtlProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </RtlProvider>
  )
}
