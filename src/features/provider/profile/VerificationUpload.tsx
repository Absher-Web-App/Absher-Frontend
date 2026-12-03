import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { describeVerificationUploadError, uploadVerificationForProfile } from './profile.mutations'
import { verificationFileSchema, verificationImageAccept } from './profile.schema'
import type { Verification } from './profile.types'
import './VerificationUpload.css'

const statusLabels = {
  unverified: 'Unverified', pending: 'Pending review', verified: 'Verified', rejected: 'Rejected',
}

function SelectedIdPhoto({ file }: { file: File }) {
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
      <p>{file.name} ({file.size.toLocaleString()} bytes)</p>
      <img ref={preview} alt="Selected ID photo preview" />
    </div>
  )
}

export function VerificationUpload({ accountId, profileId, verification }: {
  accountId: string
  profileId: string
  verification: Verification
}) {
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
        <h2 id="verification-heading">ID verification</h2>
        <span className="verification-status">{statusLabels[status]}</span>
      </div>
      {status === 'unverified' && <p>Verify your identity before submitting offers. Upload a clear photo of your ID.</p>}
      {status === 'pending' && (
        <p>{hasIdDocument ? 'Your ID photo is on file and pending review. You can upload a replacement if needed.'
          : 'Your verification is pending review. You can upload an ID photo here.'}</p>
      )}
      {status === 'rejected' && <p>Upload a new photo to request another review.</p>}
      {status === 'rejected' && reason !== null && <p><strong>Rejection reason</strong> {reason}</p>}
      {status === 'verified' && <p>Your identity has been verified.</p>}
      {status !== 'verified' && (
        <form onSubmit={submit}>
          <label htmlFor="verification-photo">{status === 'pending' && hasIdDocument ? 'Replacement ID photo' : 'ID photo'}</label>
          <p id="verification-file-help">JPEG, PNG, or WebP up to 5 MB.</p>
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
            {pending ? 'Uploading…' : status === 'pending' && hasIdDocument ? 'Replace photo' : 'Submit for review'}
          </button>
        </form>
      )}
      <p className="verification-feedback" role="status">{sent ? 'ID photo submitted for review.' : ''}</p>
      <p className="verification-feedback" id="verification-error" role="alert">
        {validation || (failure ? describeVerificationUploadError(failure) : '')}
      </p>
      {cooldown.blocked && <p role="status">Try again in {cooldown.seconds} seconds.</p>}
    </section>
  )
}
