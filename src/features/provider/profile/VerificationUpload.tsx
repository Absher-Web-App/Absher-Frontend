import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { useLang, type Text } from '../../../shared/i18n/i18n'
import { describeVerificationUploadError, uploadVerificationForProfile } from './profile.mutations'
import { verificationFileSchema, verificationImageAccept } from './profile.schema'
import type { Verification } from './profile.types'
import './VerificationUpload.css'

const statusLabels: Record<Verification['verificationStatus'], Text> = {
  unverified: { ar: 'غير موثّق', en: 'Unverified' },
  pending: { ar: 'قيد المراجعة', en: 'Pending review' },
  verified: { ar: 'موثّق', en: 'Verified' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
}

function SelectedIdPhoto({ file }: { file: File }) {
  const { tr, locale } = useLang()
  const preview = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const image = preview.current
    if (!image || typeof URL.createObjectURL !== 'function') return
    const url = URL.createObjectURL(file)
    image.src = url
    return () => {
      image.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
  }, [file])

  return (
    <div className="verification-selection">
      <p><bdi>{file.name}</bdi> ({tr(`${file.size.toLocaleString(locale)} بايت`, `${file.size.toLocaleString(locale)} bytes`)})</p>
      <img ref={preview} alt={tr('معاينة صورة الهوية المختارة', 'Selected ID photo preview')} />
    </div>
  )
}

export function VerificationUpload({ accountId, profileId, verification }: {
  accountId: string
  profileId: string
  verification: Verification
}) {
  const { tr, t } = useLang()
  const cache = useQueryClient()
  const request = useRef<AbortController | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [pending, setPending] = useState(false)
  const [validation, setValidation] = useState('')
  const [failure, setFailure] = useState<unknown>(null)
  const [sent, setSent] = useState(false)
  const cooldown = useRetryAfter(failure)
  const { verificationStatus: status, hasIdDocument, verificationRejectionReason: reason } = verification

  useEffect(() => () => request.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.current || status === 'verified' || cooldown.blocked) return

    setFailure(null)
    setSent(false)
    const result = verificationFileSchema.safeParse(file)
    if (!result.success) {
      setValidation(result.error.issues[0].message)
      return
    }

    const form = event.currentTarget
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setValidation('')
    try {
      await uploadVerificationForProfile(cache, accountId, profileId, result.data, controller.signal)
      if (controller.signal.aborted) return
      form.reset()
      setFile(null)
      setSent(true)
    } catch (error) {
      if (!controller.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) setFailure(error)
    } finally {
      request.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <section className="verification-card" aria-labelledby="verification-heading">
      <div className="verification-header">
        <h2 id="verification-heading">{tr('التحقق من الهوية', 'ID verification')}</h2>
        <span className="verification-status">{t(statusLabels[status])}</span>
      </div>
      {status === 'unverified' && <p>{tr('وثّق هويتك قبل تقديم العروض. ارفع صورة واضحة لهويتك.', 'Verify your identity before submitting offers. Upload a clear photo of your ID.')}</p>}
      {status === 'pending' && (
        <p>{hasIdDocument
          ? tr('صورة هويتك محفوظة وقيد المراجعة. يمكنك رفع صورة بديلة عند الحاجة.', 'Your ID photo is on file and pending review. You can upload a replacement if needed.')
          : tr('طلب التحقق قيد المراجعة. يمكنك رفع صورة هويتك هنا.', 'Your verification is pending review. You can upload an ID photo here.')}</p>
      )}
      {status === 'rejected' && <p>{tr('ارفع صورة جديدة لطلب مراجعة أخرى.', 'Upload a new photo to request another review.')}</p>}
      {status === 'rejected' && reason !== null && <p><strong>{tr('سبب الرفض:', 'Rejection reason:')}</strong> {reason}</p>}
      {status === 'verified' && <p>{tr('تم التحقق من هويتك.', 'Your identity has been verified.')}</p>}
      {status !== 'verified' && (
        <form onSubmit={submit}>
          <label htmlFor="verification-photo">{status === 'pending' && hasIdDocument ? tr('صورة هوية بديلة', 'Replacement ID photo') : tr('صورة الهوية', 'ID photo')}</label>
          <p id="verification-file-help">{tr('JPEG أو PNG أو WebP، بحجم 5 ميغابايت كحد أقصى.', 'JPEG, PNG, or WebP up to 5 MB.')}</p>
          <input id="verification-photo" name="file" type="file" accept={verificationImageAccept}
            aria-describedby={validation ? 'verification-file-help verification-error' : 'verification-file-help'}
            aria-invalid={Boolean(validation)} disabled={pending}
            onChange={event => {
              const next = event.currentTarget.files?.[0]
              setSent(false)
              if (!cooldown.blocked) setFailure(null)
              setValidation('')
              setFile(null)
              if (!next) return
              const result = verificationFileSchema.safeParse(next)
              if (!result.success) {
                event.currentTarget.value = ''
                setValidation(result.error.issues[0].message)
                return
              }
              setFile(result.data)
            }} />
          {file && <SelectedIdPhoto file={file} />}
          <button type="submit" disabled={pending || cooldown.blocked}>
            {pending ? tr('جارٍ الرفع…', 'Uploading…') : status === 'pending' && hasIdDocument ? tr('استبدال الصورة', 'Replace photo') : tr('إرسال للمراجعة', 'Submit for review')}
          </button>
        </form>
      )}
      <p className="verification-feedback" role="status">{sent ? tr('تم إرسال صورة الهوية للمراجعة.', 'ID photo submitted for review.') : ''}</p>
      <p className="verification-feedback" id="verification-error" role="alert">
        {validation || (failure ? describeVerificationUploadError(failure) : '')}
      </p>
      {cooldown.blocked && <p role="status">{tr(`حاول مجددًا بعد ${cooldown.seconds} ثانية.`, `Try again in ${cooldown.seconds} seconds.`)}</p>}
    </section>
  )
}
