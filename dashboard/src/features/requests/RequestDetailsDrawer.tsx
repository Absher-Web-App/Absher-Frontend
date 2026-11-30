import { Alert, Box, Button, Divider, Drawer, IconButton, Skeleton, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { getErrorMessage, isApiError } from '../../api/errors'
import { POST_DETAIL_QUERY_KEY, getPostById } from '../../api/requestsApi'
import type { AdminPostItemResponse } from '../../api/types'
import { formatDateTime } from '../../utils/format'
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
            Request details
          </Typography>
          <IconButton onClick={onClose} aria-label="Close details" edge="end">
            <X size={20} />
          </IconButton>
        </Box>

        {request ? (
          <Box sx={{ mt: 1 }}>
            <StatusChips status={post?.status ?? request.status} isExpired={post?.isExpired ?? request.isExpired} />
          </Box>
        ) : null}

        {detailQuery.isPending && request ? (
          <Box sx={{ mt: 3 }} role="status" aria-busy="true" aria-label="Loading request details">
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
                  Retry
                </Button>
              )
            }
          >
            {isApiError(detailQuery.error) && detailQuery.error.status === 404
              ? 'This request was not found.'
              : getErrorMessage(detailQuery.error, 'Could not load request details.')}
          </Alert>
        ) : post && request ? (
          <>
            <Section title="Request">
              <Field label="ID">{post.id}</Field>
              <Field label="Category">
                {post.category.nameEn} / <span dir="rtl">{post.category.nameAr}</span>
              </Field>
              <Field label="Category slug">{post.category.slug}</Field>
              <Field label="Category icon">{post.category.iconName}</Field>
              <Field label="Category active">{post.category.isActive ? 'Yes' : 'No'}</Field>
              <Field label="Description">{post.description}</Field>
              <Field label="Max price">{post.maxPrice.toLocaleString('en-US')}</Field>
              <Field label="Timing">{TIMING_LABELS[post.timingType]}</Field>
              <Field label="Offers">{post.offersCount}</Field>
              <Field label="Expired">{post.isExpired ? 'Yes' : 'No'}</Field>
            </Section>

            <Section title="People">
              <Field label="Client">{request.clientName}</Field>
              <Field label="Client ID">{post.clientId}</Field>
              <Field label="Assigned provider">{dash(request.assignedProviderName)}</Field>
              <Field label="Provider ID">{dash(post.assignedProviderId)}</Field>
              <Field label="Counterparty phone" note="Only returned to the post owner or the assigned provider while the job is active.">
                {dash(post.counterpartyPhone)}
              </Field>
            </Section>

            <Section title="Location">
              <Field label="City">{post.city}</Field>
              <Field label="Area">{post.area}</Field>
              <Field label="Exact address" note="Only returned to the post owner or the assigned provider while the job is active.">
                {dash(post.exactAddress)}
              </Field>
              <Field label="Latitude" note="Only returned to the post owner or the assigned provider while the job is active.">
                {dash(post.latitude)}
              </Field>
              <Field label="Longitude" note="Only returned to the post owner or the assigned provider while the job is active.">
                {dash(post.longitude)}
              </Field>
            </Section>

            <Section title="Timeline">
              <Field label="Created">{formatDateTime(post.createdAt)}</Field>
              <Field label="Scheduled for">{formatDateTime(post.scheduledAt)}</Field>
              <Field label="Expires">{formatDateTime(post.expiresAt)}</Field>
              <Field label="Assigned">{formatDateTime(post.assignedAt)}</Field>
              <Field label="Departed">{formatDateTime(post.departedAt)}</Field>
              <Field label="Started">{formatDateTime(post.startedAt)}</Field>
              <Field label="Completed">{formatDateTime(post.completedAt)}</Field>
              <Field label="Cancelled">{formatDateTime(post.cancelledAt)}</Field>
            </Section>
          </>
        ) : null}
      </Box>
    </Drawer>
  )
}