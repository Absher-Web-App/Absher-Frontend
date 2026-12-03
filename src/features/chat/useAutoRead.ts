import { useEffect, useRef, useSyncExternalStore } from 'react'
import { ownReadAt, timeValue } from './chat.rules'
import { useMarkConversationRead } from './chat.queries'
import type { ChatAccount, Conversation, Message } from './chat.types'

function subscribeVisibility(listener: () => void) {
  document.addEventListener('visibilitychange', listener)
  window.addEventListener('focus', listener)
  return () => {
    document.removeEventListener('visibilitychange', listener)
    window.removeEventListener('focus', listener)
  }
}

function isVisible() {
  return document.visibilityState === 'visible'
}

export function useAutoRead(account: ChatAccount, conversation: Conversation, messages: Message[], loaded: boolean) {
  const visible = useSyncExternalStore(subscribeVisibility, isVisible, () => false)
  const { mutate, isPending, error } = useMarkConversationRead(account, conversation)
  const attempted = useRef<string | null>(null)
  const readAt = timeValue(ownReadAt(conversation, account.role))
  const newestUnread = messages.findLast(message => message.senderId !== account.id && timeValue(message.createdAt) > readAt)
  const unreadMarker = newestUnread?.id ?? (conversation.unreadCount > 0
    ? `${conversation.lastActivityAt}:${conversation.unreadCount}` : null)

  useEffect(() => {
    if (!visible) {
      attempted.current = null
      return
    }
    if (!loaded || !unreadMarker || isPending || unreadMarker === attempted.current) return
    const timer = window.setTimeout(() => {
      if (!isVisible()) return
      attempted.current = unreadMarker
      mutate()
    }, 500)
    return () => window.clearTimeout(timer)
  }, [visible, loaded, unreadMarker, isPending, mutate])

  return error
}
