import { Alert, Box, Button, Divider, Drawer, IconButton, Skeleton, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { getErrorMessage, isApiError } from '../../api/errors'
import { POST_DETAIL_QUERY_KEY, getPostById } from '../../api/requestsApi'
import type { AdminPostItemResponse } from '../../api/types'
import { formatDateTime, formatNumber } from '../../utils/format'
import { TIMING_LABELS } from './requestLabels'
import { StatusChips } from './StatusChips'

interface RequestDetailsDrawerProps {
  /** The row that was clicked; `null` keeps the drawer closed. */
  request: AdminPostItemResponse | null
  onClose: () => void
}

function Field({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '170px 1fr' }, gap: { xs: 0.25, sm: 2 }, py: 1 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="body2" component="div">
          {children}
        </Typography>
        {note ? (
          <Typography variant="caption" color="text.secondary">
            {note}
          </Typography>
        ) : null}
      </Box>
    </Box>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle2" component="h3" sx={{ fontWeight: 800, mb: 0.5 }}>
        {title}
      </Typography>
      <Divider />
      {children}
    </Box>
  )
}

const dash = (value: string | number | null | undefined) => (value === null || value === undefined || value === '' ? '—' : value)

export function RequestDetailsDrawer({ request, onClose }: RequestDetailsDrawerProps) {
  const { t } = useTranslation()
  const id = request?.id ?? null
  const detailQuery = useQuery({
    queryKey: [...POST_DETAIL_QUERY_KEY, id],
    queryFn: () => getPostById(id as string),
    enabled: id !== null,
  })
  const post = detailQuery.data

  return (
    <Drawer
      anchor="right"
      open={request !== null}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 520 }, maxWidth: '100%' }, 'aria-labelledby': 'request-details-title' } }}
    >
      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
          <Typography id="request-details-title" variant="h2" component="h2">
            {t('requests.drawer.title')}
          </Typography>
          <IconButton onClick={onClose} aria-label={t('requests.drawer.closeAria')} edge="end">
            <X size={20} />
          </IconButton>
        </Box>

        {request ? (
          <Box sx={{ mt: 1 }}>
            <StatusChips status={post?.status ?? request.status} isExpired={post?.isExpired ?? request.isExpired} />
          </Box>
        ) : null}

        {detailQuery.isPending && request ? (
          <Box sx={{ mt: 3 }} role="status" aria-busy="true" aria-label={t('requests.drawer.loadingAria')}>
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} variant="rounded" height={32} sx={{ mb: 1.25 }} />
            ))}
          </Box>
        ) : detailQuery.isError ? (
          <Alert
            severity="error"
            sx={{ mt: 3 }}
            action={
              isApiError(detailQuery.error) && detailQuery.error.status === 404 ? undefined : (
                <Button color="inherit" size="small" onClick={() => void detailQuery.refetch()}>
                  {t('common.retry')}
                </Button>
              )
            }
          >
            {isApiError(detailQuery.error) && detailQuery.error.status === 404
              ? t('requests.drawer.notFound')
              : getErrorMessage(detailQuery.error, t('requests.drawer.loadFailed'))}
          </Alert>
        ) : post && request ? (
          <>
            <Section title={t('requests.drawer.sectionRequest')}>
              <Field label={t('requests.drawer.field.id')}>{post.id}</Field>
              <Field label={t('requests.drawer.field.category')}>
                {post.category.nameAr} / <span dir="ltr">{post.category.nameEn}</span>
              </Field>
              <Field label={t('requests.drawer.field.categorySlug')}>{post.category.slug}</Field>
              <Field label={t('requests.drawer.field.categoryIcon')}>{post.category.iconName}</Field>
              <Field label={t('requests.drawer.field.categoryActive')}>{post.category.isActive ? t('common.yes') : t('common.no')}</Field>
              <Field label={t('requests.drawer.field.description')}>{post.description}</Field>
              <Field label={t('requests.drawer.field.maxPrice')}>{formatNumber(post.maxPrice)}</Field>
              <Field label={t('requests.drawer.field.timing')}>{t(TIMING_LABELS[post.timingType])}</Field>
              <Field label={t('requests.drawer.field.offers')}>{post.offersCount}</Field>
              <Field label={t('requests.drawer.field.expired')}>{post.isExpired ? t('common.yes') : t('common.no')}</Field>
            </Section>

            <Section title={t('requests.drawer.sectionParties')}>
              <Field label={t('requests.drawer.field.client')}>{request.clientName}</Field>
              <Field label={t('requests.drawer.field.clientId')}>{post.clientId}</Field>
              <Field label={t('requests.drawer.field.assignedProvider')}>{dash(request.assignedProviderName)}</Field>
              <Field label={t('requests.drawer.field.providerId')}>{dash(post.assignedProviderId)}</Field>
              <Field label={t('requests.drawer.field.counterpartyPhone')} note={t('requests.drawer.privateNote')}>
                {dash(post.counterpartyPhone)}
              </Field>
            </Section>

            <Section title={t('requests.drawer.sectionLocation')}>
              <Field label={t('requests.drawer.field.city')}>{post.city}</Field>
              <Field label={t('requests.drawer.field.area')}>{post.area}</Field>
              <Field label={t('requests.drawer.field.exactAddress')} note={t('requests.drawer.privateNote')}>
                {dash(post.exactAddress)}
              </Field>
              <Field label={t('requests.drawer.field.latitude')} note={t('requests.drawer.privateNote')}>
                {dash(post.latitude)}
              </Field>
              <Field label={t('requests.drawer.field.longitude')} note={t('requests.drawer.privateNote')}>
                {dash(post.longitude)}
              </Field>
            </Section>

            <Section title={t('requests.drawer.sectionTimeline')}>
              <Field label={t('requests.drawer.field.createdAt')}>{formatDateTime(post.createdAt)}</Field>
              <Field label={t('requests.drawer.field.scheduledAt')}>{formatDateTime(post.scheduledAt)}</Field>
              <Field label={t('requests.drawer.field.expiresAt')}>{formatDateTime(post.expiresAt)}</Field>
              <Field label={t('requests.drawer.field.assignedAt')}>{formatDateTime(post.assignedAt)}</Field>
              <Field label={t('requests.drawer.field.departedAt')}>{formatDateTime(post.departedAt)}</Field>
              <Field label={t('requests.drawer.field.startedAt')}>{formatDateTime(post.startedAt)}</Field>
              <Field label={t('requests.drawer.field.completedAt')}>{formatDateTime(post.completedAt)}</Field>
              <Field label={t('requests.drawer.field.cancelledAt')}>{formatDateTime(post.cancelledAt)}</Field>
            </Section>
          </>
        ) : null}
      </Box>
    </Drawer>
  )
}