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
          قيد الإنشاء
        </Typography>
        <Typography color="text.secondary">{summary}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          سيتم بناء محتوى هذه الصفحة في {stage}.
        </Typography>
      </CardContent>
    </Card>
  )
}
