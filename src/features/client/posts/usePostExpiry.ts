import { useEffect, useState } from 'react'
import { nextOpenExpiry } from './postStatus'
import type { OwnedPostSummary } from './posts.types'

export function usePostExpiry(posts: readonly OwnedPostSummary[], refetch: () => Promise<unknown>) {
  const [now, setNow] = useState(Date.now)
  const expiry = nextOpenExpiry(posts, now)

  useEffect(() => {
    if (expiry === undefined) return

    // Browser timers accept signed 32-bit delays. Re-arm for distant expiries.
    const delay = Math.min(2_147_483_647, Math.max(0, expiry - Date.now()))
    const timer = window.setTimeout(() => {
      const currentTime = Date.now()
      setNow(currentTime)
      if (currentTime >= expiry) void refetch()
    }, delay)
    return () => window.clearTimeout(timer)
  }, [expiry, now, refetch])

  return now
}
