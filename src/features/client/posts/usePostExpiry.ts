import { useExpiryClock } from '../../../shared/lib/useExpiryClock'
import { nextOpenExpiry } from './postStatus'
import type { StatusFields } from './postStatus'

export function usePostExpiry(posts: readonly StatusFields[], refetch: () => Promise<unknown>) {
  return useExpiryClock(now => nextOpenExpiry(posts, now), refetch)
}
