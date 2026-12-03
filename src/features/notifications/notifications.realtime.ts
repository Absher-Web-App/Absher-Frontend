import type { QueryClient, QueryFilters } from '@tanstack/react-query'
import { ownProfileKey } from '../provider/profile/profile.queries'
import { queryKeys } from '../../shared/lib/queryKeys'
import { NotificationItemSchema, type NotificationItem, type NotificationsAccount, type NotificationsPage } from './notifications.types'

export function applyLiveNotification(queryClient: QueryClient, accountId: string, rawPayload: unknown, recentIds?: ReadonlySet<string>): NotificationItem | null {
  const parsed = NotificationItemSchema.safeParse(rawPayload)
  if (!parsed.success) return null

  const incoming = parsed.data
  if (recentIds?.has(incoming.id)) return null
  const filter = { queryKey: queryKeys.notifications(accountId) }
  const pages = queryClient.getQueriesData<NotificationsPage>(filter)
  // A concurrent REST load can already include the item. The first live
  // delivery still invalidates its related domain queries.
  if (pages.some(([, page]) => page?.data.some(item => item.id === incoming.id))) return incoming

  // A REST response started before the insert may still represent the old inbox.
  // Cancel it before applying the event, then retry only the interrupted queries.
  const interrupted: QueryFilters[] = queryClient.getQueryCache().findAll(filter)
    .filter(query => query.state.fetchStatus !== 'idle')
    .map(query => ({ queryKey: query.queryKey, exact: true }))
  for (const fetching of interrupted) void queryClient.cancelQueries(fetching)

  for (const [key, page] of queryClient.getQueriesData<NotificationsPage>(filter)) {
    if (!page) continue
    const params = key[2] as { unreadOnly?: boolean } | undefined
    if (params?.unreadOnly && incoming.isRead) continue

    queryClient.setQueryData<NotificationsPage>(key, {
      ...page,
      data: page.page === 1 ? [incoming, ...page.data].slice(0, page.limit) : page.data,
      unreadCount: page.unreadCount + (incoming.isRead ? 0 : 1),
      total: page.total + 1,
    })

    // The full page may have shifted by one row. Fetch its new contents on revisit.
    if (page.page > 1) void queryClient.invalidateQueries({ queryKey: key, exact: true, refetchType: 'none' })
  }

  for (const fetching of interrupted) void queryClient.invalidateQueries(fetching)
  return incoming
}

export function invalidateNotificationTargets(queryClient: QueryClient, { id, role }: NotificationsAccount, item: NotificationItem) {
  let keys: ReadonlyArray<readonly unknown[]> = []
  const { postId } = item
  if (item.type === 'chat.message_received') {
    void queryClient.invalidateQueries({ queryKey: queryKeys.chatConversationsRoot(id) })
  }
  if (role === 'client' && postId) {
    switch (item.type) {
      case 'offer.created':
        keys = [queryKeys.postOffers(id, postId), queryKeys.clientPost(id, postId)]
        break
      case 'provider.departed':
        keys = [queryKeys.clientPost(id, postId), queryKeys.clientJob(id, postId)]
        break
    }
  }
  if (role === 'provider') {
    switch (item.type) {
      case 'offer.accepted':
      case 'post.cancelled':
        keys = [queryKeys.providerOffers(id), queryKeys.providerActiveJobs(id)]
        break
      case 'job.completed':
        keys = [queryKeys.providerActiveJobs(id), queryKeys.providerEarnings(id)]
        break
      case 'provider.verification_updated':
        keys = [ownProfileKey(id, id)]
        break
    }
  }
  for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey })
}
