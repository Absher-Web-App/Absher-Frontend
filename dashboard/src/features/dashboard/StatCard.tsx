import { Box, Card, CardActionArea, CardContent, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { formatNumber } from '../../utils/format'

interface StatCardProps {
  label: string
  value: number
  /** Short line under the number (taken from the API field descriptions). */
  caption?: string
  /** Makes the whole card a link to the screen that handles these items. */
  to?: string
  /** Emphasises the card (used for action alerts with a count above zero). */
  highlight?: boolean
}

export function StatCard({ label, value, caption, to, highlight = false }: StatCardProps) {
  const content = (
    <CardContent sx={{ p: 2.5, height: '100%' }}>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>
        {label}
      </Typography>
      <Typography
        component="p"
        sx={{
          mt: 0.5,
          fontSize: '2rem',
          fontWeight: 800,
          lineHeight: 1.2,
          color: highlight ? 'warning.main' : 'text.primary',
        }}
      >
        {formatNumber(value)}
      </Typography>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {caption}
        </Typography>
      ) : null}
      {to ? (
        <Box component="span" sx={{ display: 'inline-block', mt: 1.5, color: 'primary.main', fontWeight: 700 }}>
          View
        </Box>
      ) : null}
    </CardContent>
  )

  return (
    <Card sx={highlight ? { outline: '2px solid', outlineColor: 'warning.main' } : undefined}>
      {to ? (
        <CardActionArea component={RouterLink} to={to} aria-label={`${label}: ${formatNumber(value)}. View`}>
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  )
}
