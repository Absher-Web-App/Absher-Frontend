
import {
  Card,
  CardActionArea,
  CardContent,
  Button,
  Typography,
  Box,
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { formatNumber } from '../../utils/format'

interface StatCardProps {
  label: string
  value: number
  caption?: string
  to?: string
  highlight?: boolean
}

export function StatCard({
  label,
  value,
  caption,
  to,
  highlight = false,
}: StatCardProps) {
  const { t } = useTranslation()
  const content = (
    <CardContent
      sx={{
        p: 2.5,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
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
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-start' }}>
          <Button
            component="span"
            variant="outlined"
            size="small"
          >
            {t('common.view')}
          </Button>
        </Box>
      ) : null}
    </CardContent>
  )

  return (
    <Card
      sx={{
        height: '100%',
        ...(highlight
          ? { outline: '2px solid', outlineColor: 'warning.main' }
          : {}),
      }}
    >
      {to ? (
        <CardActionArea
          component={RouterLink}
          to={to}
          aria-label={t('overview.statAria', { label, value: formatNumber(value) })}
          sx={{ height: '100%' }}
        >
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  )
}