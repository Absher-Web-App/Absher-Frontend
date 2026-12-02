import type { VerificationStatus } from '../../api/types'

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'غير موثّق',
  pending: 'قيد المراجعة',
  verified: 'موثّق',
  rejected: 'مرفوض',
}

export const VERIFICATION_COLORS: Record<VerificationStatus, 'default' | 'warning' | 'success' | 'error'> = {
  unverified: 'default',
  pending: 'warning',
  verified: 'success',
  rejected: 'error',
}
