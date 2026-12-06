import { TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const suspending = user ? !user.isSuspended : true
  const name = user?.fullName ?? ''

  let description: string
  if (!suspending) {
    description = t('suspension.descUnsuspend', { name })
  } else if (user?.role === 'provider') {
    description = t('suspension.descProvider', { name })
  } else {
    description = t('suspension.descUser', { name })
  }

  return (
    <ConfirmDialog
      open={user !== null}
      title={suspending ? t('suspension.titleSuspend') : t('suspension.titleUnsuspend')}
      message={
        <>
          <Typography component="p" color="text.secondary">
            {description}
          </Typography>
          <TextField
            label={t('suspension.reason')}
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
      confirmLabel={suspending ? t('suspension.confirmSuspend') : t('suspension.confirmUnsuspend')}
      confirmColor={suspending ? 'error' : 'success'}
      loading={loading}
      onConfirm={() => onConfirm(reason.trim())}
      onCancel={onCancel}
    />
  )
}
