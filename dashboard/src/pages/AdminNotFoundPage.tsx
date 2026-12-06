import { Button } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'

export default function AdminNotFoundPage() {
  const { t } = useTranslation()
  return (
    <PageHeader
      title={t('notFound.title')}
      description={t('notFound.description')}
      actions={
        <Button component={Link} to="/admin" variant="contained">
          {t('notFound.back')}
        </Button>
      }
    />
  )
}
