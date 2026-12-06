import type { ReactNode } from 'react'
import { Box, Button, Card, CardContent, Chip, Typography } from '@mui/material'
import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ModerationItemResponse } from '../../api/types'
import { formatDateTime } from '../../utils/format'
import { ADMIN_STATUS_COLORS, ADMIN_STATUS_LABELS, CANCEL_STATUS_LABELS, TYPE_LABELS } from './moderationLabels'

interface ModerationCardProps {
  item: ModerationItemResponse
  onUpdateStatus: (item: ModerationItemResponse) => void
  onToggleSuspension: (item: ModerationItemResponse) => void
}

function RatingStars({ rating }: { rating: number | null | undefined }) {
  const { t } = useTranslation()
  if (rating == null) return <Typography color="text.secondary">{t('moderation.card.noRating')}</Typography>
  return (
    <Box
      role="img"
      aria-label={t('moderation.card.ratingAria', { rating })}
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
    <Box sx={{ minWidth: 0, textAlign: 'start' }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700 }}>
        {label}
      </Typography>
      {children}
    </Box>
  )
}

/** One moderation record: a private client note or a post-assignment cancellation. */
export function ModerationCard({ item, onUpdateStatus, onToggleSuspension }: ModerationCardProps) {
  const { t } = useTranslation()
  const isCancellation = item.type === 'cancellation'
  const onTheWay = item.postStatusAtCancel === 'on_the_way'

  return (
    <Card component="article" aria-label={t('moderation.card.aria', { type: t(TYPE_LABELS[item.type]), client: item.clientName })}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 2 }}>
          <Chip
            size="small"
            variant="outlined"
            color={isCancellation ? 'warning' : 'info'}
            label={t(TYPE_LABELS[item.type])}
          />
          <Chip
            size="small"
            color={ADMIN_STATUS_COLORS[item.adminStatus]}
            variant={item.adminStatus === 'unread' ? 'filled' : 'outlined'}
            label={t(ADMIN_STATUS_LABELS[item.adminStatus])}
          />
          <Typography variant="body2" color="text.secondary" sx={{ ml: { sm: 'auto' } }}>
            {formatDateTime(item.createdAt)}
          </Typography>
        </Box>

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, mb: 2 }}>
          <Field label={t('moderation.card.client')}>
            <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
              <bdi>{item.clientName}</bdi>
            </Typography>
          </Field>

          <Field label={t('moderation.card.provider')}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5 }}>
              <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                <bdi>{item.providerName}</bdi>
              </Typography>
              {item.providerSuspended ? <Chip size="small" color="error" label={t('common.suspended')} /> : null}
            </Box>
          </Field>
        </Box>

        {isCancellation && item.postStatusAtCancel ? (
          <Box sx={{ mb: 2 }}>
            <Chip
              size="small"
              color={onTheWay ? 'warning' : 'default'}
              variant={onTheWay ? 'filled' : 'outlined'}
              label={t('moderation.card.cancelledDuring', { status: t(CANCEL_STATUS_LABELS[item.postStatusAtCancel]) })}
            />
          </Box>
        ) : null}

        {!isCancellation ? (
          <Box sx={{ mb: 2 }}>
            <Field label={t('moderation.card.clientRating')}>
              <RatingStars rating={item.rating} />
            </Field>
          </Box>
        ) : null}

        <Field label={isCancellation ? t('moderation.card.cancelReason') : t('moderation.card.privateNote')}>
          <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            <bdi>{item.text}</bdi>
          </Typography>
        </Field>

        {item.adminActionLog ? (
          <Box sx={{ mt: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Field label={t('moderation.card.actionLog')}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                <bdi>{item.adminActionLog}</bdi>
              </Typography>
            </Field>
          </Box>
        ) : null}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2.5 }}>
          <Button variant="contained" size="small" onClick={() => onUpdateStatus(item)}>
            {item.adminStatus === 'unread' ? t('moderation.card.review') : t('moderation.card.updateStatus')}
          </Button>
          <Button
            variant="outlined"
            size="small"
            color={item.providerSuspended ? 'success' : 'error'}
            onClick={() => onToggleSuspension(item)}
            aria-label={
              item.providerSuspended
                ? t('moderation.card.unsuspendAria', { name: item.providerName })
                : t('moderation.card.suspendAria', { name: item.providerName })
            }
          >
            {item.providerSuspended ? t('moderation.card.unsuspendProvider') : t('moderation.card.suspendProvider')}
          </Button>
        </Box>
      </CardContent>
    </Card>
  )
}