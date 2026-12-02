import { TextField, Typography } from '@mui/material'
import { useState } from 'react'
import type { UserRole } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'

/** Maximum length of `reason` in SuspendUserRequest. */
const REASON_MAX_LENGTH = 300

/** Minimal data the dialog needs; a user row or a moderation record's provider both satisfy it. */
export interface SuspensionSubject {
  fullName: string
  role: UserRole
  isSuspended: boolean
}

interface SuspensionConfirmProps {
  /** The account to suspend/unsuspend; null keeps the dialog closed. */
  user: SuspensionSubject | null
  loading: boolean
  onConfirm: (reason: string) => void
  onCancel: () => void
}

/**
 * Confirmation for suspend / unsuspend, built on the shared ConfirmDialog.
 * Give it `key={user?.id}` so the optional reason resets for each user.
 */
export function SuspensionConfirm({ user, loading, onConfirm, onCancel }: SuspensionConfirmProps) {
  const [reason, setReason] = useState('')
  const suspending = user ? !user.isSuspended : true
  const name = user?.fullName ?? ''

  let description: string
  if (!suspending) {
    description = `سيتم رفع الإيقاف عن ${name}.`
  } else if (user?.role === 'provider') {
    description = `سيتم إيقاف ${name}. لا يمكن للمزوّد الموقوف تقديم عروض جديدة، وسيتم إنهاء جلسة تسجيل دخوله.`
  } else {
    description = `سيتم إيقاف ${name} وإنهاء جلسة تسجيل دخوله.`
  }

  return (
    <ConfirmDialog
      open={user !== null}
      title={suspending ? 'إيقاف هذا المستخدم؟' : 'رفع الإيقاف عن هذا المستخدم؟'}
      message={
        <>
          <Typography component="p" color="text.secondary">
            {description}
          </Typography>
          <TextField
            label="السبب (اختياري)"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            multiline
            minRows={2}
            fullWidth
            disabled={loading}
            helperText={`${reason.length}/${REASON_MAX_LENGTH}`}
            slotProps={{ htmlInput: { maxLength: REASON_MAX_LENGTH } }}
            sx={{ mt: 2 }}
          />
        </>
      }
      confirmLabel={suspending ? 'إيقاف' : 'رفع الإيقاف'}
      confirmColor={suspending ? 'error' : 'success'}
      loading={loading}
      onConfirm={() => onConfirm(reason.trim())}
      onCancel={onCancel}
    />
  )
}
