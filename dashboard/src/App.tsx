import { CssBaseline, ThemeProvider } from '@mui/material'
import { QueryClientProvider } from '@tanstack/react-query'
import { useMemo } from 'react'
import { RouterProvider } from 'react-router-dom'
import { queryClient } from './api/queryClient'
import { AuthProvider } from './auth/AuthProvider'
import { useLanguage } from './i18n/useLanguage'
import { router } from './router/routes'
import { RtlProvider } from './theme/RtlProvider'
import { createAppTheme } from './theme/theme'

export default function App() {
  const { language } = useLanguage()
  const theme = useMemo(() => createAppTheme(language), [language])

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
