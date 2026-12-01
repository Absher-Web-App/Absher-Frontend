import { useEffect, useState } from 'react'
import { ApiError } from './apiError'

export function useRetryAfter(error: unknown) {
  const deadline = error instanceof ApiError ? error.retryAt : undefined
  const [now, setNow] = useState(Date.now)
  const seconds = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0
  useEffect(() => {
    if (!deadline || seconds === 0) return
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(1000, Math.max(0, deadline - Date.now())))
    return () => window.clearTimeout(timer)
  }, [deadline, seconds, now])
  return { blocked: seconds > 0, seconds }
}
