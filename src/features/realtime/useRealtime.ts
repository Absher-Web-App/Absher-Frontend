import { createContext, useContext } from 'react'
import type { NotificationItem } from '../notifications/notifications.types'

export type NotificationListener = (item: NotificationItem) => void
export type EmitTyping = (conversationId: string, isTyping: boolean) => void

export const RealtimeContext = createContext<{
  isConnected: boolean
  subscribeToNotifications: (listener: NotificationListener) => () => void
  emitTyping: EmitTyping
  typingByConversationId: Readonly<Record<string, string>>
}>({
  isConnected: false,
  subscribeToNotifications: () => () => {},
  emitTyping: () => {},
  typingByConversationId: {},
})

export function useRealtime() {
  return useContext(RealtimeContext)
}
