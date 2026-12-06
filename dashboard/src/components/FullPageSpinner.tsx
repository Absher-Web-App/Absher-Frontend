import { Box, CircularProgress } from '@mui/material'
import { useTranslation } from 'react-i18next'

/** Full-page loading fallback for routes that render outside the dashboard layout (e.g. login). */
export function FullPageSpinner() {
  const { t } = useTranslation()
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <CircularProgress aria-label={t('skeleton.loadingPage')} />
    </Box>
  )
}