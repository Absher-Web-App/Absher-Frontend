import { useEffect, useState } from 'react'
import i18n from '../../i18n'
import { getErrorMessage, isApiError } from '../../api/errors'
import { getVerificationDocument } from '../../api/verificationsApi'

const loading = { status: 'loading' } as const
const unavailable = { status: 'unavailable' } as const

type Preview = typeof loading | typeof unavailable |
  { status: 'available'; url: string } |
  { status: 'error'; message: string }

export function useProtectedImage(userId: string, submissionId: string | null, onStale: (status: 404 | 409) => void) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ attempt: number; state: Preview } | null>(null)

  useEffect(() => {
    if (!submissionId) return
    const controller = new AbortController()
    let objectUrl: string | undefined

    void getVerificationDocument(userId, submissionId, controller.signal).then((blob) => {
      if (controller.signal.aborted) return
      if (!blob.type.startsWith('image/')) {
        setResult({ attempt, state: { status: 'error', message: i18n.t('verifications.image.notImage') } })
        return
      }
      objectUrl = URL.createObjectURL(blob)
      setResult({ attempt, state: { status: 'available', url: objectUrl } })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (isApiError(error) && (error.status === 404 || error.status === 409)) {
        onStale(error.status)
        return
      }
      setResult({ attempt, state: { status: 'error', message: getErrorMessage(error, i18n.t('verifications.image.loadFailed')) } })
    })

    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [userId, submissionId, attempt, onStale])

  return {
    state: !submissionId ? unavailable : result?.attempt === attempt ? result.state : loading,
    retry: () => setAttempt((previous) => previous + 1),
  }
}
