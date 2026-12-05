import type { z } from 'zod'
import { appConfig } from '../../app/config'
import { ApiError } from '../../shared/api/apiError'
import { authenticatedRequest, getSession, getSessionRevision } from '../auth/session'
import {
  MarkAllReadResponseSchema, NotificationItemSchema, NotificationsPageSchema,
  type NotificationsAccount, type NotificationsParams,
} from './notifications.types'

export function notificationRequestGuard(account: NotificationsAccount, revision = getSessionRevision()) {
  const checkSession = () => {
    if (getSessionRevision() !== revision) throw new DOMException('The session changed.', 'AbortError')
  }
  checkSession()
  const session = getSession()
  if (session.status !== 'authenticated' || session.user.id !== account.id || session.user.role !== account.role) {
    throw new ApiError('A matching notification session is required.', {
      kind: 'http', status: 403, body: undefined, retryAfter: null,
    })
  }
  return checkSession
}

const useMocks = import.meta.env.DEV && appConfig.useMockApi

async function mockRequest<T>(account: NotificationsAccount, run: () => T, signal?: AbortSignal): Promise<T> {
  const checkSession = notificationRequestGuard(account)
  await new Promise(resolve => setTimeout(resolve, 150))
  signal?.throwIfAborted()
  checkSession()
  return run()
}

async function notificationsRequest<T>(
  account: NotificationsAccount,
  path: Parameters<typeof authenticatedRequest>[0],
  schema: z.ZodType<T>,
  options: Parameters<typeof authenticatedRequest>[1],
) {
  const checkSession = notificationRequestGuard(account)
  const response = await authenticatedRequest<unknown>(path, options)
  checkSession()
  const parsed = schema.safeParse(response)
  if (!parsed.success) {
    throw new ApiError('The gateway returned an invalid notifications response.', { kind: 'invalid-response' })
  }
  return parsed.data
}

export function listNotifications(account: NotificationsAccount, { unreadOnly, page, limit }: NotificationsParams, signal: AbortSignal) {
  if (useMocks) {
    return import('./notifications.mock').then(mock =>
      mockRequest(account, () => mock.mockListNotifications(account, { unreadOnly, page, limit }), signal))
  }
  const params = new URLSearchParams({ unreadOnly: String(unreadOnly), page: String(page), limit: String(limit) })
  return notificationsRequest(account, `/notifications?${params}`, NotificationsPageSchema, { signal })
}

export function markNotificationRead(account: NotificationsAccount, id: string) {
  if (useMocks) return import('./notifications.mock').then(mock => mockRequest(account, () => mock.mockMarkRead(account, id)))
  return notificationsRequest(account, `/notifications/${encodeURIComponent(id)}/read`, NotificationItemSchema, { method: 'PATCH' })
}

export function markAllNotificationsRead(account: NotificationsAccount) {
  if (useMocks) return import('./notifications.mock').then(mock => mockRequest(account, () => mock.mockMarkAllRead(account)))
  return notificationsRequest(account, '/notifications/read-all', MarkAllReadResponseSchema, { method: 'POST' })
}
