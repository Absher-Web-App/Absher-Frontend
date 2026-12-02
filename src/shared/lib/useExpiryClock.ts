import { useEffect, useState } from 'react'

/** Schedule one boundary at a time; clean up on unmount or a changed deadline. */
export function useExpiryClock(nextExpiry: (now: number) => number | undefined, refetch: () => Promise<unknown>) {
  const [now, setNow] = useState(Date.now)
  const expiry = nextExpiry(now)
  useEffect(() => {
    if (expiry === undefined || !Number.isFinite(expiry)) return
    const timer = window.setTimeout(() => {
      const current = Date.now()
      setNow(current)
      if (current >= expiry) void refetch()
    }, Math.min(2_147_483_647, Math.max(0, expiry - Date.now())))
    return () => window.clearTimeout(timer)
  }, [expiry, refetch, now])
  return now
}
