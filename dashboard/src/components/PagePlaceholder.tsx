import { Card, CardContent, Typography } from '@mui/material'

interface PagePlaceholderProps {
  stage: string
  summary: string
}

/** Clearly-labelled stand-in used until a page is implemented. Not real functionality. */
export function PagePlaceholder({ stage, summary }: PagePlaceholderProps) {
  return (
    <Card>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h3" component="h2" gutterBottom>
          Placeholder
        </Typography>
        <Typography color="text.secondary">{summary}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Content for this page is built in {stage}.
        </Typography>
      </CardContent>
    </Card>
  )
}
