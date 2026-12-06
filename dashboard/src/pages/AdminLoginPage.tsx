import { Alert, Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { BrandMark } from '../components/BrandMark'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { LoginForm } from '../features/auth/LoginForm'
import { LoginPromoPanel } from '../features/auth/LoginPromoPanel'
import { UI_COLORS } from '../theme/brand'
import { useDocumentTitle } from '../utils/useDocumentTitle'

interface LocationState {
  from?: string
}

export default function AdminLoginPage() {
  const { t } = useTranslation()
  useDocumentTitle(t('login.submit'))
  const { status, user, sessionError } = useAuth()
  const location = useLocation()
  const from = (location.state as LocationState | null)?.from
  const redirectTo = from && from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin'

  if (status === 'authenticated' && user?.role === 'admin') {
    return <Navigate to={redirectTo} replace />
  }

  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'flex', bgcolor: UI_COLORS.card }}>
      {/* Form column (right in RTL, left in LTR) */}
      <Box
        sx={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 3, sm: 6 },
          py: 5,
        }}
      >
        <Box sx={{ position: 'absolute', top: 16, insetInlineEnd: 16 }}>
          <LanguageSwitcher />
        </Box>
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          <Box sx={{ mb: 3 }}>
            {/* The logo file is 141 x 67 px, so it is shown at that native size to stay sharp. */}
            <BrandMark height={67} />
          </Box>

          <Typography variant="h1" component="h1" sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem' }, mb: 1 }}>
            {t('login.welcome')}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3.5 }}>
            {t('login.subtitle')}
          </Typography>

          {__DASHBOARD_DEMO__ && <Alert severity="info" sx={{ mb: 2 }}>{t('common.demoModeData')}</Alert>}
          {sessionError && <Alert severity="error" sx={{ mb: 2 }}>{sessionError}</Alert>}
          <LoginForm />
        </Box>
      </Box>

      <LoginPromoPanel />
    </Box>
  )
}