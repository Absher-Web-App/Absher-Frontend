import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'
import absherLogo from '../assets/brand/absher-logo.webp'

interface BrandMarkProps {
  /** Rendered height in px. The width follows the logo's own aspect ratio (141 x 67). */
  height?: number
}

/** The official Absher logo, unmodified. It is dark navy with a green check, so use it on light surfaces. */
export function BrandMark({ height = 44 }: BrandMarkProps) {
  const { t } = useTranslation()
  return (
    <Box
      component="img"
      src={absherLogo}
      alt={t('app.brandName')}
      width={141}
      height={67}
      sx={{ display: 'block', height, width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
    />
  )
}
