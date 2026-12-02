import { Alert, Box, Button, Divider, Drawer, IconButton, Skeleton, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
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
            تفاصيل الطلب
          </Typography>
          <IconButton onClick={onClose} aria-label="إغلاق التفاصيل" edge="end">
            <X size={20} />
          </IconButton>
        </Box>

        {request ? (
          <Box sx={{ mt: 1 }}>
            <StatusChips status={post?.status ?? request.status} isExpired={post?.isExpired ?? request.isExpired} />
          </Box>
        ) : null}

        {detailQuery.isPending && request ? (
          <Box sx={{ mt: 3 }} role="status" aria-busy="true" aria-label="جارٍ تحميل تفاصيل الطلب">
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
                  إعادة المحاولة
                </Button>
              )
            }
          >
            {isApiError(detailQuery.error) && detailQuery.error.status === 404
              ? 'لم يتم العثور على هذا الطلب.'
              : getErrorMessage(detailQuery.error, 'تعذّر تحميل تفاصيل الطلب.')}
          </Alert>
        ) : post && request ? (
          <>
            <Section title="الطلب">
              <Field label="المعرّف">{post.id}</Field>
              <Field label="الفئة">
                {post.category.nameAr} / <span dir="ltr">{post.category.nameEn}</span>
              </Field>
              <Field label="المعرّف النصي للفئة">{post.category.slug}</Field>
              <Field label="أيقونة الفئة">{post.category.iconName}</Field>
              <Field label="الفئة مفعّلة">{post.category.isActive ? 'نعم' : 'لا'}</Field>
              <Field label="الوصف">{post.description}</Field>
              <Field label="الحد الأقصى للسعر">{formatNumber(post.maxPrice)}</Field>
              <Field label="التوقيت">{TIMING_LABELS[post.timingType]}</Field>
              <Field label="العروض">{post.offersCount}</Field>
              <Field label="منتهي">{post.isExpired ? 'نعم' : 'لا'}</Field>
            </Section>

            <Section title="الأطراف">
              <Field label="العميل">{request.clientName}</Field>
              <Field label="معرّف العميل">{post.clientId}</Field>
              <Field label="المزوّد المُسنَد">{dash(request.assignedProviderName)}</Field>
              <Field label="معرّف المزوّد">{dash(post.assignedProviderId)}</Field>
              <Field label="جوال الطرف الآخر" note="للمالك أو المزوّد المُسنَد فقط أثناء تنفيذ العمل.">
                {dash(post.counterpartyPhone)}
              </Field>
            </Section>

            <Section title="الموقع">
              <Field label="المدينة">{post.city}</Field>
              <Field label="الحي">{post.area}</Field>
              <Field label="العنوان الدقيق" note="للمالك أو المزوّد المُسنَد فقط أثناء تنفيذ العمل.">
                {dash(post.exactAddress)}
              </Field>
              <Field label="خط العرض" note="للمالك أو المزوّد المُسنَد فقط أثناء تنفيذ العمل.">
                {dash(post.latitude)}
              </Field>
              <Field label="خط الطول" note="للمالك أو المزوّد المُسنَد فقط أثناء تنفيذ العمل.">
                {dash(post.longitude)}
              </Field>
            </Section>

            <Section title="الجدول الزمني">
              <Field label="تاريخ الإنشاء">{formatDateTime(post.createdAt)}</Field>
              <Field label="موعد التنفيذ">{formatDateTime(post.scheduledAt)}</Field>
              <Field label="تاريخ الانتهاء">{formatDateTime(post.expiresAt)}</Field>
              <Field label="تاريخ الإسناد">{formatDateTime(post.assignedAt)}</Field>
              <Field label="وقت الانطلاق">{formatDateTime(post.departedAt)}</Field>
              <Field label="وقت البدء">{formatDateTime(post.startedAt)}</Field>
              <Field label="وقت الإكمال">{formatDateTime(post.completedAt)}</Field>
              <Field label="وقت الإلغاء">{formatDateTime(post.cancelledAt)}</Field>
            </Section>
          </>
        ) : null}
      </Box>
    </Drawer>
  )
}