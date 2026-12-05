import { useCallback, useSyncExternalStore } from 'react'
import { useSession } from '../../../app/providers/session'

/*
 * The client's favorite providers.
 *
 * The gateway has no favorites endpoint yet (favorites are post-MVP in the user stories), so the
 * list is kept in this browser, one list per account. Each entry keeps a small copy of the
 * provider's public card so the favorites page shows without a request per provider; the profile
 * page always loads fresh data. When the backend adds favorites, replace this module's storage
 * with API calls and keep its hooks.
 */

export interface FavoriteProvider {
  id: string
  displayName: string
  photoUrl: string | null
  avgRating: number | null
  completedJobsCount: number
  city: string | null
  savedAt: string
}

export type FavoriteInput = Omit<FavoriteProvider, 'savedAt' | 'city' | 'photoUrl'> & {
  city?: string | null
  photoUrl?: string | null
}

const keyPrefix = 'absher-favorites:'
const listeners = new Set<() => void>()
const cache = new Map<string, FavoriteProvider[]>()
const empty: FavoriteProvider[] = []

function storage(): Storage | undefined {
  try {
    return globalThis.window?.localStorage ?? globalThis.localStorage
  } catch {
    return undefined
  }
}

function storageKey(accountId: string) {
  return keyPrefix + accountId
}

function isFavorite(value: unknown): value is FavoriteProvider {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 200 &&
    typeof item.displayName === 'string' && typeof item.savedAt === 'string' &&
    typeof item.completedJobsCount === 'number' &&
    (item.avgRating === null || typeof item.avgRating === 'number') &&
    (item.photoUrl === null || typeof item.photoUrl === 'string') &&
    (item.city === null || typeof item.city === 'string')
}

function read(accountId: string): FavoriteProvider[] {
  const cached = cache.get(accountId)
  if (cached) return cached
  let list: FavoriteProvider[] = []
  try {
    const parsed: unknown = JSON.parse(storage()?.getItem(storageKey(accountId)) ?? '[]')
    if (Array.isArray(parsed)) list = parsed.filter(isFavorite)
  } catch {
    // Missing, private mode or damaged data: start with an empty list.
  }
  cache.set(accountId, list)
  return list
}

function write(accountId: string, list: FavoriteProvider[]) {
  cache.set(accountId, list)
  try {
    storage()?.setItem(storageKey(accountId), JSON.stringify(list))
  } catch {
    // Storage full or disabled: the change lasts for this visit only.
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Another tab of the same browser changed the list.
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(keyPrefix)) {
      cache.delete(event.key.slice(keyPrefix.length))
      listener()
    }
  }
  globalThis.addEventListener?.('storage', onStorage)
  return () => {
    listeners.delete(listener)
    globalThis.removeEventListener?.('storage', onStorage)
  }
}

export function toggleFavorite(accountId: string, provider: FavoriteInput) {
  const list = read(accountId)
  if (list.some(item => item.id === provider.id)) {
    write(accountId, list.filter(item => item.id !== provider.id))
    return false
  }
  const entry: FavoriteProvider = {
    id: provider.id,
    displayName: provider.displayName,
    photoUrl: provider.photoUrl ?? null,
    avgRating: provider.avgRating,
    completedJobsCount: provider.completedJobsCount,
    city: provider.city ?? null,
    savedAt: new Date().toISOString(),
  }
  write(accountId, [entry, ...list])
  return true
}

export function removeFavorite(accountId: string, providerId: string) {
  const list = read(accountId)
  if (list.some(item => item.id === providerId)) write(accountId, list.filter(item => item.id !== providerId))
}

/** The signed-in client's favorites, newest first. Empty for guests and providers. */
export function useFavorites() {
  const session = useSession()
  const accountId = session.status === 'authenticated' && session.user.role === 'client' ? session.user.id : null
  const list = useSyncExternalStore(subscribe, () => (accountId ? read(accountId) : empty), () => empty)
  const toggle = useCallback((provider: FavoriteInput) => (accountId ? toggleFavorite(accountId, provider) : false), [accountId])
  const remove = useCallback((providerId: string) => { if (accountId) removeFavorite(accountId, providerId) }, [accountId])
  const has = useCallback((providerId: string) => list.some(item => item.id === providerId), [list])
  return { list, available: accountId !== null, toggle, remove, has }
}
