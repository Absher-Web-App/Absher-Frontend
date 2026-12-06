import type { VerificationStatus } from '../../api/types'

/** Translation keys, resolve with t(VERIFICATION_LABELS[status]). */
export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: 'verification.unverified',
  pending: 'verification.pending',
  verified: 'verification.verified',
  rejected: 'verification.rejected',
}

export const VERIFICATION_COLORS: Record<VerificationStatus, 'default' | 'warning' | 'success' | 'error'> = {
  unverified: 'default',
  pending: 'warning',
  verified: 'success',
  rejected: 'error',
}
