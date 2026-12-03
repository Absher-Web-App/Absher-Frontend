import { useCallback, useEffect, useRef } from 'react'
import { useRealtime } from '../realtime/useRealtime'

export function useChatTyping(conversationId: string) {
  const { emitTyping, isConnected, typingByConversationId } = useRealtime()
  const lastSentAt = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const stop = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = undefined
    if (lastSentAt.current) {
      lastSentAt.current = 0
      emitTyping(conversationId, false)
    }
  }, [conversationId, emitTyping])

  useEffect(() => stop, [stop, isConnected])

  function update(isTyping: boolean) {
    if (!isTyping || !isConnected) {
      stop()
      return
    }
    const now = Date.now()
    if (now - lastSentAt.current >= 1_000) {
      lastSentAt.current = now
      emitTyping(conversationId, true)
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(stop, 2_000)
  }

  return { update, stop, typingUserId: typingByConversationId[conversationId] }
}
