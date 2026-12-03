import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react'
import { subscribeRealtime } from './realtime.connection'
import { RealtimeContext, type EmitTyping, type NotificationListener } from './useRealtime'

export function RealtimeProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient()
  const [isConnected, setConnected] = useState(false)
  const [typingByConversationId, setTyping] = useState<Record<string, string>>({})
  const [listeners] = useState(() => new Set<NotificationListener>())
  const emitter = useRef<EmitTyping | undefined>(undefined)
  const emitTyping = useCallback<EmitTyping>((id, isTyping) => { emitter.current?.(id, isTyping) }, [])
  const subscribeToNotifications = useCallback((listener: NotificationListener) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }, [listeners])
  const value = useMemo(() => ({ isConnected, subscribeToNotifications, emitTyping, typingByConversationId }),
    [isConnected, subscribeToNotifications, emitTyping, typingByConversationId])

  useEffect(() => {
    const timers = new Map<string, number>()
    function clearTyping(conversationId: string) {
      window.clearTimeout(timers.get(conversationId))
      timers.delete(conversationId)
      setTyping(current => {
        if (!current[conversationId]) return current
        const next = { ...current }
        delete next[conversationId]
        return next
      })
    }
    function clearTimers() {
      for (const timer of timers.values()) window.clearTimeout(timer)
      timers.clear()
    }
    const stop = subscribeRealtime(queryClient, connected => {
      setConnected(connected)
      if (!connected) {
        clearTimers()
        setTyping({})
      }
    }, item => {
      for (const listener of listeners) listener(item)
    }, undefined, {
      setEmitter(value) { emitter.current = value },
      onTyping({ conversationId, userId, isTyping }) {
        if (!isTyping) {
          clearTyping(conversationId)
          return
        }
        window.clearTimeout(timers.get(conversationId))
        timers.set(conversationId, window.setTimeout(() => clearTyping(conversationId), 3_500))
        setTyping(current => current[conversationId] === userId ? current : { ...current, [conversationId]: userId })
      },
    })
    return () => { stop(); clearTimers() }
  }, [queryClient, listeners])

  return <RealtimeContext value={value}>{children}</RealtimeContext>
}
