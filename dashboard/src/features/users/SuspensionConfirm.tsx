import { zodResolver } from '@hookform/resolvers/zod'
import { TextField, Typography } from '@mui/material'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import type { UserRole } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { SUSPENSION_REASON_MAX_LENGTH, suspensionSchema } from './suspensionSchema'
import type { SuspensionFormValues } from './suspensionSchema'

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
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<SuspensionFormValues>({
    resolver: zodResolver(suspensionSchema),
    defaultValues: { reason: '' },
  })
  // MUI's TextField puts `ref` on the root div, so the input ref goes through `inputRef` to let focus-on-error work.
  const { ref: reasonRef, ...reasonField } = register('reason')
  const reasonLength = useWatch({ control, name: 'reason' }).length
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

  // Schema errors are translation keys, resolved here (same convention as LoginForm).
  const reasonError = errors.reason?.message ? t(errors.reason.message, { defaultValue: errors.reason.message }) : undefined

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
            {...reasonField}
            inputRef={reasonRef}
            multiline
            minRows={2}
            fullWidth
            disabled={loading}
            error={Boolean(errors.reason)}
            helperText={reasonError ?? `${reasonLength}/${SUSPENSION_REASON_MAX_LENGTH}`}
            slotProps={{ htmlInput: { maxLength: SUSPENSION_REASON_MAX_LENGTH } }}
            sx={{ mt: 2 }}
          />
        </>
      }
      confirmLabel={suspending ? t('suspension.confirmSuspend') : t('suspension.confirmUnsuspend')}
      confirmColor={suspending ? 'error' : 'success'}
      loading={loading}
      onConfirm={() => void handleSubmit((values) => onConfirm(values.reason))()}
      onCancel={onCancel}
    />
  )
}