import { Button } from '@mui/material'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'

export default function AdminNotFoundPage() {
  return (
    <PageHeader
      title="Page not found"
      description="The page you are looking for does not exist."
      actions={
        <Button component={Link} to="/admin" variant="contained">
          Back to Overview
        </Button>
      }
    />
  )
}
