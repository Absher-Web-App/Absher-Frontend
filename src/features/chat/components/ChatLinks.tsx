import { Link, NavLink } from 'react-router'
import { z } from 'zod'
import { getSessionRevision } from '../../auth/session'
import { conversationsPageSize, useChatAccount, useConversationByPost, useConversations } from '../chat.queries'
import { messagesPath } from '../chat.rules'
import { describeChatError } from '../chat.api'
import type { ChatAccount } from '../chat.types'
import './Chat.css'

function MessagesLink({ account, onNavigate }: { account: ChatAccount; onNavigate?: () => void }) {
  const inbox = useConversations(account, { page: 1, limit: conversationsPageSize })
  const unread = inbox.data?.data.reduce((count, item) => count + item.unreadCount, 0) ?? 0
  const partial = (inbox.data?.total ?? 0) > conversationsPageSize
  return (
    <NavLink to={messagesPath(account.role)} onClick={onNavigate}
      aria-label={unread ? `Messages (${partial ? 'at least ' : ''}${unread} unread)` : 'Messages'}>
      Messages {unread > 0 && <span className="chat-nav-count" aria-hidden="true">{unread}{partial ? '+' : ''}</span>}
    </NavLink>
  )
}

export function ChatNavLink({ onNavigate }: { onNavigate?: () => void }) {
  const account = useChatAccount()
  return account ? <li><MessagesLink key={getSessionRevision()} account={account} onNavigate={onNavigate} /></li> : null
}

function PostChatLink({ account, postId }: { account: ChatAccount; postId: string }) {
  const query = useConversationByPost(account, postId)
  if (query.isError) return <p role="alert">{describeChatError(query.error, 'Could not check chat availability.')}{' '}
    <button type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>Retry</button></p>
  const conversation = query.data
  if (!conversation) return null
  return <p><Link to={messagesPath(account.role, conversation.id)}>
    {conversation.status === 'closed' ? 'View chat history' : 'Open chat'}
  </Link></p>
}

export function ChatPostLink({ postId }: { postId: string }) {
  const account = useChatAccount()
  return account && z.uuid().safeParse(postId).success
    ? <PostChatLink key={`${getSessionRevision()}:${postId}`} account={account} postId={postId} /> : null
}
