import { Box, CircularProgress } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

/** Protects every /admin/* route except /admin/login. */
export function AdminRouteGuard() {
  const { t } = useTranslation()
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress aria-label={t('auth.checkingSession')} />
      </Box>
    )
  }

  if (status !== 'authenticated' || user?.role !== 'admin') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
