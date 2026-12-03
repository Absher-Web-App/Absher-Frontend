import type { QueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import { appConfig } from '../../app/config'
import { getSession, getSessionAccessToken, getSessionRevision, refreshAccessTokenIfExpired, subscribeSession } from '../auth/session'
import { applyLiveNotification, invalidateNotificationTargets } from '../notifications/notifications.realtime'
import type { NotificationItem } from '../notifications/notifications.types'
import { queryKeys } from '../../shared/lib/queryKeys'
import { chatEventHandlers } from '../chat/chat.realtime'
import type { Typing } from '../chat/chat.types'
import { CHAT_TYPING, NOTIFICATION_NEW } from './realtime.events'
import type { EmitTyping } from './useRealtime'

export function subscribeRealtime(
  queryClient: QueryClient,
  onConnectionChange: (connected: boolean) => void,
  onNotification: (item: NotificationItem) => void,
  createSocket = io,
  chat?: { onTyping: (typing: Typing) => void; setEmitter: (emitter?: EmitTyping) => void },
) {
  if (appConfig.useMockApi) return () => {}

  const apiBase = appConfig.apiBaseUrl
  const namespace = (apiBase === '/v1' ? '' : new URL(apiBase).origin) + '/realtime'

  function openConnection(user: { id: string; role: 'client' | 'provider' }, revision: number, token: string) {
    const socket = createSocket(namespace, {
      path: '/socket.io',
      auth: { token },
      autoConnect: false,
      forceNew: true,
      transports: ['websocket', 'polling'],
      tryAllTransports: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
    })
    let active = true
    let currentToken = token
    let typingVersion = 0
    const recentIds = new Set<string>()
    const isCurrent = () => active && getSessionRevision() === revision && getSessionAccessToken() === currentToken

    function connected() {
      if (!isCurrent()) return
      onConnectionChange(true)
      const inbox = { queryKey: queryKeys.notificationsRoot }
      // A refetch normally reuses a pending first load. Restart that load too,
      // since its snapshot may predate the first successful socket connection.
      void queryClient.cancelQueries({
        ...inbox,
        predicate: query => query.state.data === undefined && query.state.fetchStatus !== 'idle',
      })
      void queryClient.invalidateQueries(inbox)
      const chatQueries = { queryKey: queryKeys.chatAccount(user.id) }
      void queryClient.cancelQueries({
        ...chatQueries,
        predicate: query => query.state.data === undefined && query.state.fetchStatus !== 'idle',
      })
      void queryClient.invalidateQueries(chatQueries)
    }

    function disconnected() {
      if (isCurrent()) onConnectionChange(false)
    }

    function notification(payload: unknown) {
      if (!isCurrent() || !socket.connected) return
      const item = applyLiveNotification(queryClient, user.id, payload, recentIds)
      if (!item) return
      recentIds.add(item.id)
      // Also deduplicate deliveries when no cached page can retain the item.
      if (recentIds.size > 256) {
        const oldest = recentIds.values().next()
        if (!oldest.done) recentIds.delete(oldest.value)
      }
      invalidateNotificationTargets(queryClient, user, item)
      onNotification(item)
    }

    const chatHandlers = Object.entries(chatEventHandlers(queryClient, user, event => chat?.onTyping(event)))
      .map(([event, handle]) => [event, (payload: unknown) => {
        if (isCurrent() && socket.connected) handle(payload)
      }] as const)
    for (const [event, handle] of chatHandlers) socket.on(event, handle)

    socket.on('connect', connected)
    socket.on('disconnect', disconnected)
    socket.on(NOTIFICATION_NEW, notification)

    return {
      revision,
      socket,
      async emitTyping(conversationId: string, isTyping: boolean) {
        if (!isCurrent()) return
        const version = ++typingVersion
        if (isTyping) {
          try { await refreshAccessTokenIfExpired() } catch { return }
        }
        if (version === typingVersion && isCurrent() && socket.connected) {
          socket.volatile.emit(CHAT_TYPING, { conversationId, isTyping })
        }
      },
      rotate(nextToken: string) {
        if (nextToken === currentToken) return
        onConnectionChange(false)
        socket.disconnect()
        currentToken = nextToken
        socket.auth = { token: nextToken }
        socket.connect()
      },
      close() {
        active = false
        socket.off('connect', connected)
        socket.off('disconnect', disconnected)
        socket.off(NOTIFICATION_NEW, notification)
        for (const [event, handle] of chatHandlers) socket.off(event, handle)
        socket.disconnect()
      },
    }
  }

  let current: ReturnType<typeof openConnection> | undefined
  function syncSession() {
    const session = getSession()
    const token = getSessionAccessToken()
    const revision = getSessionRevision()
    if (current && (revision !== current.revision || !token)) {
      current.close()
      current = undefined
      onConnectionChange(false)
    }
    if (!token || session.status !== 'authenticated' || session.user.role === 'admin') return
    if (current) {
      current.rotate(token)
    } else {
      current = openConnection({ id: session.user.id, role: session.user.role }, revision, token)
      current.socket.connect()
    }
  }

  chat?.setEmitter((id, isTyping) => { void current?.emitTyping(id, isTyping) })
  const unsubscribe = subscribeSession(syncSession)
  syncSession()
  return () => {
    chat?.setEmitter()
    unsubscribe()
    current?.close()
  }
}
