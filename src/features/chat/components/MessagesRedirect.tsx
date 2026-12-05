import { Navigate, useParams } from 'react-router'
import { z } from 'zod'
import { ContentSkeleton } from '../../../shared/ui/Skeleton'
import { useLang } from '../../../shared/i18n/i18n'
import { getSessionRevision } from '../../auth/session'
import { useChatAccount, useConversation } from '../chat.queries'
import type { ChatAccount } from '../chat.types'

/*
 * There is no separate messages page: each chat lives inside its service page. Old links to
 * /client/messages/:id and /provider/messages/:id (from earlier notifications or bookmarks) land
 * here and move on to the service the conversation belongs to.
 */

function servicePath(role: ChatAccount['role'], postId?: string) {
  if (role === 'client') return postId ? `/client/posts/${encodeURIComponent(postId)}` : '/client'
  return postId ? `/provider/jobs/${encodeURIComponent(postId)}` : '/provider/jobs'
}

function ConversationRedirect({ account, conversationId }: { account: ChatAccount; conversationId: string }) {
  const query = useConversation(account, conversationId)
  const { tr } = useLang()
  if (query.isPending) return <ContentSkeleton label={tr('جارٍ فتح المحادثة…', 'Opening the chat…')} rows={1} />
  const postId = query.data?.postId
  return <Navigate to={servicePath(account.role, postId) + (postId ? '#post-chat' : '')} replace />
}

export function MessagesRedirect() {
  const account = useChatAccount()
  const { conversationId } = useParams()
  if (!account) return <Navigate to="/" replace />
  if (!conversationId || !z.uuid().safeParse(conversationId).success) return <Navigate to={servicePath(account.role)} replace />
  return <ConversationRedirect key={`${getSessionRevision()}:${conversationId}`} account={account} conversationId={conversationId} />
}
