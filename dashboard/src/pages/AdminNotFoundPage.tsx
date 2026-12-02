import { Button } from '@mui/material'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'

export default function AdminNotFoundPage() {
  return (
    <PageHeader
      title="الصفحة غير موجودة"
      description="الصفحة التي تبحث عنها غير موجودة."
      actions={
        <Button component={Link} to="/admin" variant="contained">
          العودة إلى نظرة عامة
        </Button>
      }
    />
  )
}
