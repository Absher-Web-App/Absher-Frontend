import { useState } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { z } from 'zod'
import { getSessionRevision } from '../../auth/session'
import { describeChatError } from '../chat.api'
import { conversationsPageSize, useChatAccount, useConversation, useConversations } from '../chat.queries'
import { messagesPath } from '../chat.rules'
import type { ChatAccount, ConversationFilter } from '../chat.types'
import { ChatThread } from './ChatThread'
import './Chat.css'

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const filters = [
  { label: 'All', status: undefined },
  { label: 'Active', status: 'active' },
  { label: 'Closed', status: 'closed' },
] as const

function ConversationList({ account }: { account: ChatAccount }) {
  const [status, setStatus] = useState<ConversationFilter['status']>()
  const [page, setPage] = useState(1)
  const query = useConversations(account, { page, limit: conversationsPageSize, status })
  const data = query.isPlaceholderData ? undefined : query.data
  const hasNext = Boolean(data && data.total > data.page * data.limit)

  return (
    <section className="chat-list" aria-label="Conversations">
      <div className="chat-filters" role="group" aria-label="Filter conversations">
        {filters.map(filter => <button key={filter.label} type="button" aria-pressed={status === filter.status}
          onClick={() => { setStatus(filter.status); setPage(1) }}>{filter.label}</button>)}
      </div>
      {query.isError ? <p role="alert">{describeChatError(query.error, 'Could not load conversations.')}{' '}
        <button type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>Retry</button></p>
        : !data ? <p role="status">Loading conversations…</p>
          : data.data.length === 0 ? <p>{page > 1 ? 'No conversations on this page.' : 'No conversations yet.'}</p>
            : <ul>{data.data.map(item => (
              <li key={item.id}>
                <NavLink end to={messagesPath(account.role, item.id)}>
                  <strong>{item.counterparty.fullName}</strong>
                  <span>{item.post.categoryNameEn} · {item.status === 'closed' ? 'Closed' : 'Active'}</span>
                  {item.lastMessagePreview && <span className="chat-preview">{item.lastMessagePreview}</span>}
                  <span className="chat-message-meta">
                    <time dateTime={item.lastActivityAt}>{dateTime.format(new Date(item.lastActivityAt))}</time>
                    {item.unreadCount > 0 && <span>{item.unreadCount} unread</span>}
                  </span>
                </NavLink>
              </li>
            ))}</ul>}
      {data && (page > 1 || hasNext) && <nav className="chat-filters" aria-label="Conversation pages">
        <button type="button" disabled={page <= 1 || query.isError} onClick={() => setPage(current => current - 1)}>Previous</button>
        <span>Page {page}</span>
        <button type="button" disabled={!hasNext || query.isError} onClick={() => setPage(current => current + 1)}>Next</button>
      </nav>}
    </section>
  )
}

function SelectedThread({ account, conversationId }: { account: ChatAccount; conversationId: string }) {
  const query = useConversation(account, conversationId)
  if (query.isPending) return <p role="status">Loading conversation…</p>
  if (query.isError) return <p role="alert">{describeChatError(query.error, 'Could not load the conversation.')}{' '}
    <button type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>Retry</button></p>
  return <ChatThread account={account} conversation={query.data} />
}

export function ConversationInbox() {
  const account = useChatAccount()
  const { conversationId } = useParams()
  if (!account) return <><h1>Messages</h1><p>Messages are unavailable in this session.</p></>
  const revision = getSessionRevision()
  return (
    <div className="chat-page">
      <h1>Messages</h1>
      <div className="chat-columns">
        <ConversationList key={revision} account={account} />
        {conversationId ? z.uuid().safeParse(conversationId).success
          ? <SelectedThread key={`${revision}:${conversationId}`} account={account} conversationId={conversationId} />
          : <p role="alert">This conversation is unavailable. <Link to={messagesPath(account.role)}>Back to messages</Link></p>
          : <p>Select a conversation to view messages.</p>}
      </div>
    </div>
  )
}
