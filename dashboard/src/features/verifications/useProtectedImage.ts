import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../api/errors'
import { getVerificationDocument } from '../../api/verificationsApi'

export type ProtectedImageState =
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'error'; message: string }

/**
 * Loads a private ID image through the authenticated API client and exposes it as an object URL.
 * The URL is revoked when the component unmounts, the user changes, or the load is retried.
 * Deliberately not cached by TanStack Query: private documents should not linger in memory.
 */
export function useProtectedImage(userId: string) {
  const [state, setState] = useState<ProtectedImageState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    getVerificationDocument(userId)
      .then((blob) => {
        if (cancelled) return
        if (!blob.type.startsWith('image/')) {
          setState({ status: 'error', message: 'The uploaded document is not a displayable image.' })
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setState({ status: 'ready', url: objectUrl })
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: getErrorMessage(error, 'Could not load the ID image.') })
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [userId, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }, [])

  return { state, retry }
}
