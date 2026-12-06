import { zodResolver } from '@hookform/resolvers/zod'
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton,
  TextField, Typography, useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { getWriteErrorMessage } from '../../api/errors'
import type { ProviderVerificationItemResponse, ReviewProviderVerificationRequest } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { formatDateTime } from '../../utils/format'
import { rejectionReasonSchema } from './rejectionReasonSchema'
import type { RejectionReasonFormValues } from './rejectionReasonSchema'
import { useProtectedImage } from './useProtectedImage'
import { VERIFICATION_COLORS, VERIFICATION_LABELS } from './verificationLabels'

/** Translation keys of the one-click rejection reasons. */
const REASON_KEYS = [
  'verifications.dialog.reasonUnclear',
  'verifications.dialog.reasonPartial',
  'verifications.dialog.reasonNotId',
]
const MAX_ZOOM = 3

interface IdReviewDialogProps {
  item: ProviderVerificationItemResponse
  onClose: () => void
  onStale: (status: 404 | 409) => void
  onDecision: (body: ReviewProviderVerificationRequest) => Promise<void>
}

export function IdReviewDialog({ item, onClose, onStale, onDecision }: IdReviewDialogProps) {
  const { t } = useTranslation()
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'))
  const titleId = useId()
  const submissionId = item.hasIdDocument ? item.submissionId : null
  const { state: image, retry } = useProtectedImage(item.userId, submissionId, onStale)
  const [rendered, setRendered] = useState<{ url: string; ratio: number } | null>(null)
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [turns, setTurns] = useState(0)
  const [showReason, setShowReason] = useState(false)
  // Validated only when "Continue" is pressed; an error clears as soon as the reviewer edits the reason.
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    clearErrors,
    formState: { errors },
  } = useForm<RejectionReasonFormValues>({
    resolver: zodResolver(rejectionReasonSchema),
    defaultValues: { reason: '' },
    reValidateMode: 'onSubmit',
  })
  // MUI's TextField puts `ref` on the root div, so the input ref goes through `inputRef` to let focus-on-error work.
  const { ref: reasonRef, onChange: onReasonChange, ...reasonField } = register('reason')
  const [decision, setDecision] = useState<ReviewProviderVerificationRequest | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)

  const currentImage = image.status === 'available' && rendered?.url === image.url ? rendered : null
  const broken = image.status === 'available' && brokenUrl === image.url
  const canDecide = !!currentImage && !broken && !!submissionId && item.verificationStatus === 'pending' && !saving
  const rotated = turns % 2 !== 0
  const ratio = currentImage ? (rotated ? 1 / currentImage.ratio : currentImage.ratio) : 1
  // Schema errors are translation keys, resolved here (same convention as LoginForm).
  const reasonError = errors.reason?.message ? t(errors.reason.message, { defaultValue: errors.reason.message }) : null

  function proposeRejection() {
    if (!canDecide || !submissionId) return
    // On invalid input handleSubmit sets the error and focuses the reason field; values.reason is already trimmed.
    void handleSubmit((values) => {
      setError(null)
      setDecision({ status: 'rejected', reason: values.reason, submissionId })
    })()
  }

  async function confirmDecision() {
    if (!decision || !canDecide || submitting.current) return
    submitting.current = true
    setSaving(true)
    try {
      await onDecision(decision)
    } catch (failure) {
      setDecision(null)
      setError(getWriteErrorMessage(failure))
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  function resetViewer() {
    setZoom(1)
    setTurns(0)
  }

  const imageError = broken ? t('verifications.dialog.imageFailed') : image.status === 'error' ? image.message : null

  return (
    <>
      <Dialog
        open
        onClose={() => { if (!saving) onClose() }}
        fullWidth
        maxWidth="lg"
        fullScreen={fullScreen}
        aria-labelledby={titleId}
        disableRestoreFocus
      >
        <DialogTitle id={titleId} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          {t('verifications.dialog.title')}
          {__DASHBOARD_DEMO__ && <Chip size="small" label={t('common.demoMode')} color="warning" />}
        </DialogTitle>
        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 7fr) minmax(0, 3fr)' } }}>
            <Box sx={{ minWidth: 0 }}>
              {image.status === 'unavailable' ? (
                <Alert severity="info">
                  {item.hasIdDocument ? t('verifications.dialog.noIdentifier') : t('verifications.dialog.noDocument')}
                </Alert>
              ) : imageError ? (
                <Alert severity="error" action={
                  <Button color="inherit" size="small" onClick={() => { resetViewer(); retry() }}>{t('common.retry')}</Button>
                }>
                  {imageError}
                </Alert>
              ) : (
                <>
                  {!currentImage && (
                    <Skeleton variant="rounded" width="100%" height={240} role="status" aria-busy="true"
                      aria-label={t('verifications.dialog.loadingImage')} />
                  )}
                  {image.status === 'available' && (
                    <Box
                      key={image.url}
                      dir="ltr"
                      role="region"
                      aria-label={t('verifications.dialog.viewerAria')}
                      tabIndex={currentImage ? 0 : -1}
                      sx={{
                        height: 'clamp(220px, 48dvh, 560px)', containerType: 'size', overflow: 'auto',
                        borderRadius: 2, bgcolor: 'action.hover',
                        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                        position: currentImage ? 'relative' : 'absolute',
                        visibility: currentImage ? 'visible' : 'hidden',
                      }}
                    >
                      <Box sx={{ display: 'grid', placeItems: 'center', width: 'max-content', minWidth: '100%', minHeight: '100%' }}>
                        <Box sx={{
                          position: 'relative', width: 'min(' + zoom * 100 + 'cqw, ' + zoom * 100 * ratio + 'cqh)',
                          aspectRatio: ratio,
                        }}>
                          <Box
                            component="img"
                            src={image.url}
                            alt={t('verifications.dialog.imageAlt', { name: item.fullName })}
                            onLoad={({ currentTarget }) => {
                              const { naturalWidth, naturalHeight } = currentTarget
                              if (naturalWidth && naturalHeight) setRendered({ url: image.url, ratio: naturalWidth / naturalHeight })
                              else setBrokenUrl(image.url)
                            }}
                            onError={() => setBrokenUrl(image.url)}
                            style={{ left: '50%', transform: 'translate(-50%, -50%) rotate(' + turns * 90 + 'deg)' }}
                            sx={{
                              position: 'absolute', top: '50%',
                              width: '100%', height: '100%',
                              ...(rotated && {
                                width: 'min(' + zoom * 100 / ratio + 'cqw, ' + zoom * 100 + 'cqh)',
                                height: 'min(' + zoom * 100 + 'cqw, ' + zoom * 100 * ratio + 'cqh)',
                              }),
                              maxWidth: 'none', objectFit: 'contain',
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>
                  )}
                </>
              )}
              {currentImage && !broken && (
                <Box role="group" aria-label={t('verifications.dialog.toolsAria')} sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
                  <Button size="small" onClick={() => setZoom(Math.min(MAX_ZOOM, zoom + 0.5))} disabled={zoom === MAX_ZOOM}>{t('verifications.dialog.zoomIn')}</Button>
                  <Button size="small" onClick={() => setZoom(Math.max(1, zoom - 0.5))} disabled={zoom === 1}>{t('verifications.dialog.zoomOut')}</Button>
                  <Button size="small" onClick={() => setTurns((value) => (value + 1) % 4)}>{t('verifications.dialog.rotate')}</Button>
                  <Button size="small" onClick={resetViewer}>{t('verifications.dialog.reset')}</Button>
                  <Typography role="status" variant="body2" sx={{ alignSelf: 'center', px: 1 }} dir="ltr">{zoom * 100}%</Typography>
                </Box>
              )}
            </Box>

            <Box sx={{ display: 'grid', gap: 1.5, alignContent: 'start', minWidth: 0, overflowWrap: 'anywhere' }}>
              <Typography variant="h3" component="p" dir="auto">{item.fullName}</Typography>
              <Chip size="small" label={VERIFICATION_LABELS[item.verificationStatus]}
                color={VERIFICATION_COLORS[item.verificationStatus]} variant="outlined" sx={{ justifySelf: 'start' }} />
              <Typography variant="body2" color="text.secondary">
                <bdi>{item.city}</bdi> · <bdi dir="ltr">{item.email}</bdi> · <bdi dir="ltr">{item.phone}</bdi>
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {item.submittedAt
                  ? t('verifications.dialog.uploadedAt', { date: formatDateTime(item.submittedAt) })
                  : t('verifications.unknownDate')}
              </Typography>
              {item.bio && <Typography dir="auto">{item.bio}</Typography>}
              {item.verificationRejectionReason && (
                <Alert severity="info" icon={false} sx={{ '& .MuiAlert-message': { minWidth: 0 } }}>
                  {t('verifications.dialog.previousReason')} <bdi>{item.verificationRejectionReason}</bdi>
                </Alert>
              )}
              {showReason && (
                <>
                  <TextField
                    label={t('verifications.dialog.reasonLabel')}
                    {...reasonField}
                    onChange={(event) => { void onReasonChange(event); clearErrors('reason') }}
                    inputRef={reasonRef}
                    autoFocus
                    multiline
                    minRows={2}
                    fullWidth
                    disabled={saving}
                    error={!!reasonError}
                    helperText={reasonError ?? t('verifications.dialog.reasonHelper')}
                    slotProps={{ htmlInput: { dir: 'auto' } }}
                  />
                  <Box role="group" aria-label={t('verifications.dialog.suggestionsAria')} sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {REASON_KEYS.map((key) => (
                      <Chip key={key} size="small" label={t(key)} variant="outlined"
                        disabled={saving} onClick={() => {
                          setValue('reason', t(key))
                          clearErrors('reason')
                          setFocus('reason')
                        }} />
                    ))}
                  </Box>
                </>
              )}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ flexShrink: 0, px: 2, pb: 2, gap: 0.5, flexWrap: 'wrap' }}>
          <Button onClick={() => onClose()} disabled={saving} color="inherit">{t('verifications.dialog.close')}</Button>
          <Button
            onClick={() => { if (showReason) proposeRejection(); else setShowReason(true) }}
            disabled={!canDecide} variant="outlined" color="error"
          >
            {showReason ? t('verifications.dialog.continueReject') : t('verifications.dialog.reject')}
          </Button>
          <Button
            onClick={() => {
              if (canDecide && submissionId) {
                setError(null)
                setDecision({ status: 'verified', submissionId })
              }
            }}
            disabled={!canDecide} variant="contained" color="success"
          >
            {t('verifications.dialog.approve')}
          </Button>
        </DialogActions>
      </Dialog>
      <ConfirmDialog
        open={decision !== null && (canDecide || saving)}
        title={decision?.status === 'rejected' ? t('verifications.dialog.confirmRejectTitle') : t('verifications.dialog.confirmApproveTitle')}
        message={
          decision?.status === 'rejected'
            ? (
              <Box sx={{ overflowWrap: 'anywhere' }}>
                <Trans i18nKey="verifications.dialog.confirmRejectBody" values={{ name: item.fullName }} components={{ b: <bdi /> }} />
                <br />
                <bdi style={{ whiteSpace: 'pre-wrap' }}>{decision.reason}</bdi>
              </Box>
            )
            : <Trans i18nKey="verifications.dialog.confirmApproveBody" values={{ name: item.fullName }} components={{ b: <bdi /> }} />
        }
        confirmLabel={decision?.status === 'rejected' ? t('verifications.dialog.reject') : t('verifications.dialog.approve')}
        confirmColor={decision?.status === 'rejected' ? 'error' : 'success'}
        loading={saving}
        onConfirm={() => void confirmDecision()}
        onCancel={() => setDecision(null)}
      />
    </>
  )
}