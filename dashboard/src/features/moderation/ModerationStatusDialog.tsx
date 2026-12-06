import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  TextField,
} from '@mui/material'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { getErrorMessage } from '../../api/errors'
import type { ModerationItemResponse, UpdateModerationStatusRequest } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ADMIN_STATUS_LABELS, TYPE_LABELS } from './moderationLabels'

/** Maximum length of `adminActionLog` in UpdateModerationStatusRequest. */
const LOG_MAX_LENGTH = 500

type SettableStatus = UpdateModerationStatusRequest['adminStatus']

interface ModerationStatusDialogProps {
  item: ModerationItemResponse
  onClose: () => void
  /** Performs the update; must reject on failure so the error can be shown here. */
  onConfirm: (body: UpdateModerationStatusRequest) => Promise<void>
}

/** Choose `reviewed` or `action_taken` (never `unread`), add an optional log, then confirm. */
export function ModerationStatusDialog({ item, onClose, onConfirm }: ModerationStatusDialogProps) {
  const { t } = useTranslation()
  const titleId = useId()
  const [status, setStatus] = useState<SettableStatus>(item.adminStatus === 'action_taken' ? 'action_taken' : 'reviewed')
  const [log, setLog] = useState(item.adminActionLog ?? '')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const originalLog = (item.adminActionLog ?? '').trim()
  const trimmedLog = log.trim()
  const hasChanges = status !== item.adminStatus || trimmedLog !== originalLog

  function buildBody(): UpdateModerationStatusRequest {
    const body: UpdateModerationStatusRequest = { adminStatus: status }
    if (trimmedLog) body.adminActionLog = trimmedLog
    else if (originalLog) body.adminActionLog = null // the admin cleared an existing log
    return body
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (hasChanges) setConfirmOpen(true)
  }

  async function handleConfirm() {
    setSaving(true)
    try {
      await onConfirm(buildBody())
    } catch (err) {
      setConfirmOpen(false)
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog
        open
        onClose={() => {
          if (!saving) onClose()
        }}
        fullWidth
        maxWidth="sm"
        aria-labelledby={titleId}
      >
        <DialogTitle id={titleId}>{t('moderation.dialog.title')}</DialogTitle>
        <form onSubmit={handleSubmit} noValidate>
          <DialogContent sx={{ display: 'grid', gap: 2.5, pt: 1 }}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            <FormControl>
              <FormLabel id={`${titleId}-status`}>
                {t('moderation.dialog.legend', { type: t(TYPE_LABELS[item.type]), client: item.clientName })}
              </FormLabel>
              <RadioGroup
                aria-labelledby={`${titleId}-status`}
                value={status}
                onChange={(event) => setStatus(event.target.value as SettableStatus)}
              >
                <FormControlLabel value="reviewed" control={<Radio />} label={t(ADMIN_STATUS_LABELS.reviewed)} />
                <FormControlLabel value="action_taken" control={<Radio />} label={t(ADMIN_STATUS_LABELS.action_taken)} />
              </RadioGroup>
            </FormControl>
            <TextField
              label={t('moderation.dialog.log')}
              value={log}
              onChange={(event) => setLog(event.target.value)}
              multiline
              minRows={3}
              fullWidth
              helperText={`${log.length}/${LOG_MAX_LENGTH}`}
              slotProps={{ htmlInput: { maxLength: LOG_MAX_LENGTH } }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: 'wrap' }}>
            <Button onClick={onClose} disabled={saving} color="inherit">
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="contained" disabled={saving || !hasChanges}>
              {t('common.save')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        title={t('moderation.dialog.confirmTitle')}
        message={t(trimmedLog ? 'moderation.dialog.confirmBodyWithLog' : 'moderation.dialog.confirmBody', {
          type: t(TYPE_LABELS[item.type]),
          client: item.clientName,
          status: t(ADMIN_STATUS_LABELS[status]),
        })}
        confirmLabel={t('common.save')}
        loading={saving}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  )
}
