import { Card, CardContent, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

interface PagePlaceholderProps {
  stage: string
  summary: string
}

/** Clearly-labelled stand-in used until a page is implemented. Not real functionality. */
export function PagePlaceholder({ stage, summary }: PagePlaceholderProps) {
  const { t } = useTranslation()
  return (
    <Card>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h3" component="h2" gutterBottom>
          {t('placeholder.title')}
        </Typography>
        <Typography color="text.secondary">{summary}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {t('placeholder.body', { stage })}
        </Typography>
      </CardContent>
    </Card>
  )
}
