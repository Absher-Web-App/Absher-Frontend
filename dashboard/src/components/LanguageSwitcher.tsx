import { Button } from '@mui/material'
import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLanguage } from '../i18n/useLanguage'

/** One-click Arabic <-> English toggle. The label is the language you will switch TO, written in that language. */
export function LanguageSwitcher() {
  const { t } = useTranslation()
  const { language, setLanguage } = useLanguage()
  const target = language === 'ar' ? 'en' : 'ar'

  return (
    <Button
      variant="outlined"
      size="small"
      color="inherit"
      onClick={() => setLanguage(target)}
      startIcon={<Languages size={16} aria-hidden="true" />}
      aria-label={t('language.switchAria')}
      lang={target}
      sx={{ whiteSpace: 'nowrap' }}
    >
      {t(`language.${target}`)}
    </Button>
  )
}
