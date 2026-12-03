import { getSessionRevision } from '../auth/session'

let current: { conversationId: string; revision: number } | undefined

export function registerChatView(conversationId: string) {
  const view = { conversationId, revision: getSessionRevision() }
  current = view
  return () => { if (current === view) current = undefined }
}

export function isChatVisible(conversationId: string) {
  return current?.conversationId === conversationId && current.revision === getSessionRevision() &&
    typeof document !== 'undefined' && document.visibilityState === 'visible'
}
