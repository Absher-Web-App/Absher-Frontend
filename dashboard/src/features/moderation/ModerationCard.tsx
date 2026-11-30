import type { ReactNode } from 'react'
import { Box, Button, Card, CardContent, Chip, Typography } from '@mui/material'
import { Star } from 'lucide-react'
import type { ModerationItemResponse } from '../../api/types'
import { formatDateTime } from '../../utils/format'
import { ADMIN_STATUS_COLORS, ADMIN_STATUS_LABELS, CANCEL_STATUS_LABELS, TYPE_LABELS } from './moderationLabels'

interface ModerationCardProps {
  item: ModerationItemResponse
  onUpdateStatus: (item: ModerationItemResponse) => void
  onToggleSuspension: (item: ModerationItemResponse) => void
}

function RatingStars({ rating }: { rating: number | null | undefined }) {
  if (rating == null) return <Typography color="text.secondary">No rating</Typography>
  return (
    <Box
      role="img"
      aria-label={`Rating ${rating} out of 5`}
      sx={{ display: 'inline-flex', gap: 0.25, color: 'warning.main', verticalAlign: 'middle' }}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={18} fill={i < rating ? 'currentColor' : 'none'} aria-hidden="true" />
      ))}
    </Box>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700 }}>
        {label}
      </Typography>
      {children}
    </Box>
  )
}

/** One moderation record: a private client note or a post-assignment cancellation. */
export function ModerationCard({ item, onUpdateStatus, onToggleSuspension }: ModerationCardProps) {
  const isCancellation = item.type === 'cancellation'
  const onTheWay = item.postStatusAtCancel === 'on_the_way'

  return (
    <Card component="article" aria-label={`${TYPE_LABELS[item.type]} from ${item.clientName}`}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 2 }}>
          <Chip
            size="small"
            variant="outlined"
            color={isCancellation ? 'warning' : 'info'}
            label={TYPE_LABELS[item.type]}
          />
          <Chip
            size="small"
            color={ADMIN_STATUS_COLORS[item.adminStatus]}
            variant={item.adminStatus === 'unread' ? 'filled' : 'outlined'}
            label={ADMIN_STATUS_LABELS[item.adminStatus]}
          />
          <Typography variant="body2" color="text.secondary" sx={{ ml: { sm: 'auto' } }}>
            {formatDateTime(item.createdAt)}
          </Typography>
        </Box>

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, mb: 2 }}>
          <Field label="Client">
            <Typography dir="auto" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
              {item.clientName}
            </Typography>
          </Field>
          <Field label="Provider">
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
              <Typography dir="auto" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                {item.providerName}
              </Typography>
              {item.providerSuspended ? <Chip size="small" color="error" label="Suspended" /> : null}
            </Box>
          </Field>
        </Box>

        {isCancellation && item.postStatusAtCancel ? (
          <Box sx={{ mb: 2 }}>
            <Chip
              size="small"
              color={onTheWay ? 'warning' : 'default'}
              variant={onTheWay ? 'filled' : 'outlined'}
              label={`Cancelled while: ${CANCEL_STATUS_LABELS[item.postStatusAtCancel]}`}
            />
          </Box>
        ) : null}

        {!isCancellation ? (
          <Box sx={{ mb: 2 }}>
            <Field label="Client rating">
              <RatingStars rating={item.rating} />
            </Field>
          </Box>
        ) : null}

        <Field label={isCancellation ? 'Cancellation reason' : 'Private note from client'}>
          <Typography dir="auto" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {item.text}
          </Typography>
        </Field>

        {item.adminActionLog ? (
          <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Field label="Admin action log">
              <Typography dir="auto" variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {item.adminActionLog}
              </Typography>
            </Field>
          </Box>
        ) : null}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2.5 }}>
          <Button variant="contained" size="small" onClick={() => onUpdateStatus(item)}>
            {item.adminStatus === 'unread' ? 'Review' : 'Update status'}
          </Button>
          <Button
            variant="outlined"
            size="small"
            color={item.providerSuspended ? 'success' : 'error'}
            onClick={() => onToggleSuspension(item)}
            aria-label={`${item.providerSuspended ? 'Unsuspend' : 'Suspend'} provider ${item.providerName}`}
          >
            {item.providerSuspended ? 'Unsuspend provider' : 'Suspend provider'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  )
}
