import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Link,
  Skeleton,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useId, useState } from 'react'
import { getErrorMessage } from '../../api/errors'
import type { ProviderVerificationItemResponse, ReviewProviderVerificationRequest } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { formatDateTime } from '../../utils/format'
import { useProtectedImage } from './useProtectedImage'
import { VERIFICATION_COLORS, VERIFICATION_LABELS } from './verificationLabels'

/** Rejection reason limits from ReviewProviderVerificationRequest (min 3 characters). */
const REASON_MIN_LENGTH = 3
const REASON_MAX_LENGTH = 300

interface IdReviewDialogProps {
  item: ProviderVerificationItemResponse
  onClose: () => void
  /** Sends the decision; must reject on failure so the error can be shown here. */
  onDecision: (body: ReviewProviderVerificationRequest) => Promise<void>
}

type Decision = 'verified' | 'rejected'

export function IdReviewDialog({ item, onClose, onDecision }: IdReviewDialogProps) {
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const titleId = useId()
  const { state: image, retry } = useProtectedImage(item.userId)

  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [decision, setDecision] = useState<Decision | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const trimmedReason = reason.trim()
  const imageReady = image.status === 'ready'

  function handleApprove() {
    setError(null)
    setReasonError(null)
    setDecision('verified')
  }

  function handleReject() {
    setError(null)
    if (trimmedReason.length < REASON_MIN_LENGTH) {
      setReasonError(`Enter at least ${REASON_MIN_LENGTH} characters explaining the rejection.`)
      return
    }
    setReasonError(null)
    setDecision('rejected')
  }

  async function handleConfirm() {
    if (!decision) return
    setSaving(true)
    try {
      await onDecision(decision === 'verified' ? { status: 'verified' } : { status: 'rejected', reason: trimmedReason })
    } catch (err) {
      setDecision(null)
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
        maxWidth="md"
        fullScreen={fullScreen}
        aria-labelledby={titleId}
      >
        <DialogTitle id={titleId}>Review ID document</DialogTitle>
        <DialogContent>
          {error ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          ) : null}

          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.3fr) minmax(0, 1fr)' } }}>
            {/* ID image (private: loaded through the authenticated client) */}
            <Box>
              <Box
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  minHeight: 240,
                  borderRadius: 3,
                  overflow: 'hidden',
                  bgcolor: 'action.hover',
                }}
              >
                {image.status === 'loading' ? (
                  <Skeleton
                    variant="rounded"
                    width="100%"
                    height={280}
                    role="status"
                    aria-busy="true"
                    aria-label="Loading ID image"
                  />
                ) : image.status === 'error' ? (
                  <Box sx={{ p: 2, width: '100%' }}>
                    <Alert
                      severity="error"
                      action={
                        <Button color="inherit" size="small" onClick={retry}>
                          Retry
                        </Button>
                      }
                    >
                      {image.message}
                    </Alert>
                  </Box>
                ) : (
                  <Box
                    component="img"
                    src={image.url}
                    alt={`ID document of ${item.fullName}`}
                    sx={{ display: 'block', maxWidth: '100%', maxHeight: { xs: '50vh', md: '65vh' }, objectFit: 'contain' }}
                  />
                )}
              </Box>
              {image.status === 'ready' ? (
                <Link href={image.url} target="_blank" rel="noopener noreferrer" sx={{ display: 'inline-block', mt: 1 }}>
                  Open full size
                </Link>
              ) : null}
            </Box>

            {/* Provider details + decision */}
            <Box sx={{ display: 'grid', gap: 2, alignContent: 'start', minWidth: 0 }}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                <Typography variant="h3" component="p" dir="auto" sx={{ overflowWrap: 'anywhere' }}>
                  {item.fullName}
                </Typography>
                <Chip
                  size="small"
                  label={VERIFICATION_LABELS[item.verificationStatus]}
                  color={VERIFICATION_COLORS[item.verificationStatus]}
                  variant="outlined"
                />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                {item.email} · <span dir="ltr">{item.phone}</span> · {item.city}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Last updated {formatDateTime(item.updatedAt)}
              </Typography>
              {item.bio ? (
                <Typography dir="auto" sx={{ overflowWrap: 'anywhere' }}>
                  {item.bio}
                </Typography>
              ) : null}
              {item.verificationRejectionReason ? (
                <Alert severity="warning" icon={false}>
                  Previously rejected: {item.verificationRejectionReason}
                </Alert>
              ) : null}

              <TextField
                label="Rejection reason"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value)
                  setReasonError(null)
                }}
                multiline
                minRows={3}
                fullWidth
                disabled={saving}
                error={Boolean(reasonError)}
                helperText={
                  reasonError ??
                  `Required to reject (at least ${REASON_MIN_LENGTH} characters). The provider sees this and can re-upload. ${reason.length}/${REASON_MAX_LENGTH}`
                }
                slotProps={{ htmlInput: { maxLength: REASON_MAX_LENGTH } }}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: 'wrap' }}>
          <Button onClick={onClose} disabled={saving} color="inherit">
            Close
          </Button>
          <Button onClick={handleReject} disabled={saving || !imageReady} variant="outlined" color="error">
            Reject
          </Button>
          <Button
            onClick={handleApprove}
            disabled={saving || !imageReady || item.verificationStatus === 'verified'}
            variant="contained"
            color="success"
          >
            Approve
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={decision !== null}
        title={decision === 'rejected' ? 'Reject this ID?' : 'Approve this ID?'}
        message={
          decision === 'rejected'
            ? `${item.fullName}'s ID will be rejected. The provider will see this reason and can upload a new ID: “${trimmedReason}”`
            : `${item.fullName} will be marked as verified.`
        }
        confirmLabel={decision === 'rejected' ? 'Reject' : 'Approve'}
        confirmColor={decision === 'rejected' ? 'error' : 'success'}
        loading={saving}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setDecision(null)}
      />
    </>
  )
}
