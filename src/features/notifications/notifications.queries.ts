import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../shared/lib/queryKeys'
import { getSessionRevision } from '../auth/session'
import { useRealtime } from '../realtime/useRealtime'
import { listNotifications, markAllNotificationsRead, markNotificationRead, notificationRequestGuard } from './notifications.api'
import type { NotificationsAccount, NotificationsPage, NotificationsParams } from './notifications.types'

export function notificationsOptions(account: NotificationsAccount, params: NotificationsParams, isConnected: boolean) {
  return queryOptions({
    queryKey: queryKeys.notificationsList(account.id, params),
    queryFn: ({ signal }) => listNotifications(account, params, signal),
    staleTime: 10_000,
    refetchInterval: isConnected ? false : 30_000,
    placeholderData: keepPreviousData,
  })
}

export function useNotifications(account: NotificationsAccount, params: NotificationsParams) {
  const { isConnected } = useRealtime()
  return useQuery(notificationsOptions(account, params, isConnected))
}

export function useMarkNotificationRead(account: NotificationsAccount) {
  const cache = useQueryClient()
  const revision = getSessionRevision()
  const filter = { queryKey: queryKeys.notifications(account.id) }

  return useMutation({
    scope: { id: `notifications:${account.role}:${account.id}` },
    mutationFn: async (id: string) => {
      const checkSession = notificationRequestGuard(account, revision)
      const updated = await markNotificationRead(account, id)
      checkSession()
      await cache.cancelQueries(filter)
      checkSession()
      const pages = cache.getQueriesData<NotificationsPage>(filter)
      const wasUnread = pages.some(([, page]) => page?.data.some(item => item.id === updated.id && !item.isRead))

      for (const [key, page] of pages) {
        if (!page) continue
        const unreadOnly = (key[2] as NotificationsParams).unreadOnly
        cache.setQueryData<NotificationsPage>(key, {
          ...page,
          data: unreadOnly
            ? page.data.filter(item => item.id !== updated.id)
            : page.data.map(item => item.id === updated.id ? updated : item),
          unreadCount: wasUnread ? Math.max(0, page.unreadCount - 1) : page.unreadCount,
          total: unreadOnly && wasUnread ? Math.max(0, page.total - 1) : page.total,
        })
      }

      await cache.invalidateQueries(filter)
    },
  })
}

export function useMarkAllNotificationsRead(account: NotificationsAccount) {
  const cache = useQueryClient()
  const revision = getSessionRevision()
  const filter = { queryKey: queryKeys.notifications(account.id) }

  return useMutation({
    scope: { id: `notifications:${account.role}:${account.id}` },
    mutationFn: async () => {
      const checkSession = notificationRequestGuard(account, revision)
      const before = cache.getQueriesData<NotificationsPage>(filter)
      await markAllNotificationsRead(account)
      checkSession()
      await cache.cancelQueries(filter)
      checkSession()
      for (const [key, page] of before) {
        // If a live event or a REST fetch changed the page while the write was
        // pending, let the next response resolve which items the server marked.
        if (!page || cache.getQueryData(key) !== page) continue
        const unreadOnly = (key[2] as NotificationsParams).unreadOnly
        cache.setQueryData<NotificationsPage>(key, {
          ...page,
          data: unreadOnly ? [] : page.data.map(item => ({ ...item, isRead: true })),
          unreadCount: 0,
          total: unreadOnly ? 0 : page.total,
        })
      }
      await cache.invalidateQueries(filter)
    },
  })
}
