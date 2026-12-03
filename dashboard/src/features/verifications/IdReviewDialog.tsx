import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton,
  TextField, Typography, useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useId, useRef, useState } from 'react'
import { getWriteErrorMessage } from '../../api/errors'
import type { ProviderVerificationItemResponse, ReviewProviderVerificationRequest } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { formatDateTime } from '../../utils/format'
import { useProtectedImage } from './useProtectedImage'
import { VERIFICATION_COLORS, VERIFICATION_LABELS } from './verificationLabels'

const REASON_MIN_LENGTH = 3
const REASON_MAX_LENGTH = 300
const REASONS = ['الصورة غير واضحة', 'جزء من الهوية غير ظاهر', 'الوثيقة المرفوعة ليست هوية']
const MAX_ZOOM = 3

interface IdReviewDialogProps {
  item: ProviderVerificationItemResponse
  onClose: () => void
  onStale: (status: 404 | 409) => void
  onDecision: (body: ReviewProviderVerificationRequest) => Promise<void>
}

export function IdReviewDialog({ item, onClose, onStale, onDecision }: IdReviewDialogProps) {
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'))
  const titleId = useId()
  const submissionId = item.hasIdDocument ? item.submissionId : null
  const { state: image, retry } = useProtectedImage(item.userId, submissionId, onStale)
  const [rendered, setRendered] = useState<{ url: string; ratio: number } | null>(null)
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [turns, setTurns] = useState(0)
  const [showReason, setShowReason] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [decision, setDecision] = useState<ReviewProviderVerificationRequest | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)
  const reasonInput = useRef<HTMLTextAreaElement>(null)

  const currentImage = image.status === 'available' && rendered?.url === image.url ? rendered : null
  const broken = image.status === 'available' && brokenUrl === image.url
  const canDecide = !!currentImage && !broken && !!submissionId && item.verificationStatus === 'pending' && !saving
  const rotated = turns % 2 !== 0
  const ratio = currentImage ? (rotated ? 1 / currentImage.ratio : currentImage.ratio) : 1
  const trimmedReason = reason.trim()

  function proposeRejection() {
    if (!canDecide || !submissionId) return
    if (trimmedReason.length < REASON_MIN_LENGTH || trimmedReason.length > REASON_MAX_LENGTH) {
      setReasonError('أدخل سببًا من 3 إلى 300 حرف.')
      reasonInput.current?.focus()
      return
    }
    setError(null)
    setDecision({ status: 'rejected', reason: trimmedReason, submissionId })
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

  const imageError = broken ? 'تعذّر عرض الصورة.' : image.status === 'error' ? image.message : null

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
          مراجعة مستند الهوية
          {__DASHBOARD_DEMO__ && <Chip size="small" label="وضع العرض التجريبي" color="warning" />}
        </DialogTitle>
        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 7fr) minmax(0, 3fr)' } }}>
            <Box sx={{ minWidth: 0 }}>
              {image.status === 'unavailable' ? (
                <Alert severity="info">
                  {item.hasIdDocument ? 'لا يتوفر معرّف لهذا المستند. يتعذّر مراجعته حاليًا.' : 'لا يتوفر مستند هوية لهذا المزوّد.'}
                </Alert>
              ) : imageError ? (
                <Alert severity="error" action={
                  <Button color="inherit" size="small" onClick={() => { resetViewer(); retry() }}>إعادة المحاولة</Button>
                }>
                  {imageError}
                </Alert>
              ) : (
                <>
                  {!currentImage && (
                    <Skeleton variant="rounded" width="100%" height={240} role="status" aria-busy="true"
                      aria-label="جارٍ تحميل صورة الهوية" />
                  )}
                  {image.status === 'available' && (
                    <Box
                      key={image.url}
                      dir="ltr"
                      role="region"
                      aria-label="عارض صورة الهوية"
                      tabIndex={currentImage ? 0 : -1}
                      sx={{
                        height: 'clamp(220px, 48dvh, 560px)', containerType: 'size', overflow: 'auto',
                        borderRadius: 2, bgcolor: 'action.hover',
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
                            alt={'مستند هوية ' + item.fullName}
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
                <Box role="group" aria-label="أدوات عرض الهوية" sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>
                  <Button size="small" onClick={() => setZoom(Math.min(MAX_ZOOM, zoom + 0.5))} disabled={zoom === MAX_ZOOM}>تكبير</Button>
                  <Button size="small" onClick={() => setZoom(Math.max(1, zoom - 0.5))} disabled={zoom === 1}>تصغير</Button>
                  <Button size="small" onClick={() => setTurns((value) => (value + 1) % 4)}>تدوير</Button>
                  <Button size="small" onClick={resetViewer}>إعادة الضبط</Button>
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
                تاريخ الرفع: {item.submittedAt ? formatDateTime(item.submittedAt) : 'تاريخ الرفع غير معروف'}
              </Typography>
              {item.bio && <Typography dir="auto">{item.bio}</Typography>}
              {item.verificationRejectionReason && (
                <Alert severity="info" icon={false} sx={{ '& .MuiAlert-message': { minWidth: 0 } }}>
                  سبب الرفض السابق: <bdi>{item.verificationRejectionReason}</bdi>
                </Alert>
              )}
              {showReason && (
                <>
                  <TextField
                    label="سبب الرفض"
                    value={reason}
                    onChange={(event) => { setReason(event.target.value); setReasonError(null) }}
                    inputRef={reasonInput}
                    autoFocus
                    multiline
                    minRows={2}
                    fullWidth
                    disabled={saving}
                    error={!!reasonError}
                    helperText={reasonError ?? 'سيظهر السبب النهائي للمزوّد. أدخل من 3 إلى 300 حرف.'}
                    slotProps={{ htmlInput: { dir: 'auto' } }}
                  />
                  <Box role="group" aria-label="أسباب الرفض المقترحة" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                    {REASONS.map((suggestion) => (
                      <Chip key={suggestion} size="small" label={suggestion} variant="outlined"
                        disabled={saving} onClick={() => {
                          setReason(suggestion)
                          setReasonError(null)
                          reasonInput.current?.focus()
                        }} />
                    ))}
                  </Box>
                </>
              )}
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ flexShrink: 0, px: 2, pb: 2, gap: 0.5, flexWrap: 'wrap' }}>
          <Button onClick={() => onClose()} disabled={saving} color="inherit">إغلاق</Button>
          <Button
            onClick={() => { if (showReason) proposeRejection(); else setShowReason(true) }}
            disabled={!canDecide} variant="outlined" color="error"
          >
            {showReason ? 'متابعة الرفض' : 'رفض'}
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
            اعتماد
          </Button>
        </DialogActions>
      </Dialog>
      <ConfirmDialog
        open={decision !== null && (canDecide || saving)}
        title={decision?.status === 'rejected' ? 'رفض هذه الهوية؟' : 'اعتماد هذه الهوية؟'}
        message={
          decision?.status === 'rejected'
            ? <Box sx={{ overflowWrap: 'anywhere' }}>سيظهر للمزوّد <bdi>{item.fullName}</bdi> هذا السبب:<br /><bdi style={{ whiteSpace: 'pre-wrap' }}>{decision.reason}</bdi></Box>
            : <>سيتم توثيق هوية <bdi>{item.fullName}</bdi>.</>
        }
        confirmLabel={decision?.status === 'rejected' ? 'رفض' : 'اعتماد'}
        confirmColor={decision?.status === 'rejected' ? 'error' : 'success'}
        loading={saving}
        onConfirm={() => void confirmDecision()}
        onCancel={() => setDecision(null)}
      />
    </>
  )
}
