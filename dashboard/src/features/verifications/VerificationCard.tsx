import { Box, Button, Card, CardContent, Chip, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import type { ProviderVerificationItemResponse } from '../../api/types'
import { formatDateTime } from '../../utils/format'
import { VERIFICATION_COLORS, VERIFICATION_LABELS } from './verificationLabels'

interface VerificationCardProps {
  item: ProviderVerificationItemResponse
  onReview: (item: ProviderVerificationItemResponse) => void
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700 }}>
        {label}
      </Typography>
      <Typography component="div" dir="auto" sx={{ overflowWrap: 'anywhere' }}>
        {children}
      </Typography>
    </Box>
  )
}

export function VerificationCard({ item, onReview }: VerificationCardProps) {
  return (
    <Card component="article" aria-label={`توثيق هوية ${item.fullName}`} sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, sm: 3 }, height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
          <Typography variant="h3" component="h2" dir="auto" sx={{ overflowWrap: 'anywhere' }}>
            {item.fullName}
          </Typography>
          <Chip
            size="small"
            label={VERIFICATION_LABELS[item.verificationStatus]}
            color={VERIFICATION_COLORS[item.verificationStatus]}
            variant={item.verificationStatus === 'pending' ? 'filled' : 'outlined'}
          />
        </Box>

        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <Field label="البريد الإلكتروني">
            <span dir="ltr">{item.email}</span>
          </Field>
          <Field label="رقم الجوال">
            <span dir="ltr">{item.phone}</span>
          </Field>
          <Field label="المدينة">{item.city}</Field>
          <Field label="آخر تحديث">{formatDateTime(item.updatedAt)}</Field>
        </Box>

        {item.bio ? (
          <Field label="نبذة">
            <Box
              component="span"
              sx={{ display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
            >
              {item.bio}
            </Box>
          </Field>
        ) : null}

        {item.verificationRejectionReason ? (
          <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Field label="سبب الرفض السابق">{item.verificationRejectionReason}</Field>
          </Box>
        ) : null}

        <Box sx={{ mt: 'auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
          <Button
            variant="contained"
            size="small"
            disabled={!item.hasIdDocument}
            onClick={() => onReview(item)}
            aria-label={`مراجعة هوية ${item.fullName}`}
          >
            مراجعة الهوية
          </Button>
          {!item.hasIdDocument ? (
            <Typography variant="body2" color="text.secondary">
              لم يتم رفع هوية بعد
            </Typography>
          ) : null}
        </Box>
      </CardContent>
    </Card>
  )
}
