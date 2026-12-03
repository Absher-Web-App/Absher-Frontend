import { useEffect, useMemo, useRef, useState } from 'react'
import { appConfig } from '../../../app/config'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { chatStatus, describeChatError } from '../chat.api'
import { useChatOutbox, useMessages, useSendMessage } from '../chat.queries'
import { canSendInConversation, compareMessages, ownReadAt, timeValue } from '../chat.rules'
import { sendMessageSchema, type ChatAccount, type Conversation, type Message } from '../chat.types'
import { registerChatView } from '../chat.view'
import { useAutoRead } from '../useAutoRead'
import { useChatTyping } from '../useChatTyping'

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function avatarSource(value: string | null) {
  if (!value) return undefined
  try {
    const gateway = new URL(appConfig.apiBaseUrl, window.location.origin)
    const url = new URL(value, gateway.origin)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href
  } catch {
    return undefined
  }
}

function ChatParticipant({ participant }: { participant: Conversation['counterparty'] }) {
  const [failed, setFailed] = useState(false)
  const src = avatarSource(participant.avatarUrl)
  const initials = participant.fullName.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('')
  return src && !failed
    ? <img className="chat-avatar" src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    : <span className="chat-avatar" aria-hidden="true">{initials}</span>
}

export function ChatThread({ account, conversation }: { account: ChatAccount; conversation: Conversation }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const history = useMessages(account, conversation.id)
  const outbox = useChatOutbox(account.id, conversation.id)
  const send = useSendMessage(account, conversation)
  const [draft, setDraft] = useState('')
  const [validation, setValidation] = useState('')
  const { update: updateTyping, stop: stopTyping, typingUserId } = useChatTyping(conversation.id)
  const messages = useMemo(() => {
    const byId = new Map<string, Message>()
    const bySenderDraft = new Set<string>()
    for (const page of history.data?.pages ?? []) {
      for (const message of page.data) {
        const draftId = message.clientMessageId && `${message.senderId}:${message.clientMessageId}`
        if (byId.has(message.id) || (draftId && bySenderDraft.has(draftId))) continue
        if (draftId) bySenderDraft.add(draftId)
        byId.set(message.id, message)
      }
    }
    return [...byId.values()].sort(compareMessages)
  }, [history.data])
  const unresolved = outbox.filter(item => !messages.some(message => message.senderId === account.id &&
    message.clientMessageId === item.clientMessageId))
  const failure = unresolved.findLast(item => item.state === 'failed')?.error
  const cooldown = useRetryAfter(failure)
  const writeBlocked = history.isError && !history.data
  const closed = !canSendInConversation(conversation) || chatStatus(failure) === 409
  const forbidden = chatStatus(failure) === 403 || chatStatus(failure) === 404
  const otherReadAt = timeValue(ownReadAt(conversation, account.role === 'client' ? 'provider' : 'client'))

  useEffect(() => {
    heading.current?.focus()
    return registerChatView(conversation.id)
  }, [conversation.id])
  useEffect(() => { if (closed || forbidden) stopTyping() }, [closed, forbidden, stopTyping])
  const readError = useAutoRead(account, conversation, messages, Boolean(history.data))

  function submit() {
    if (closed || forbidden || cooldown.blocked || !history.data) return
    const parsed = sendMessageSchema.safeParse({ body: draft, clientMessageId: crypto.randomUUID() })
    if (!parsed.success) {
      setValidation(parsed.error.issues[0].message)
      return
    }
    stopTyping()
    setValidation('')
    setDraft('')
    send.mutate(parsed.data)
  }

  return (
    <section className="chat-thread" aria-label={`Conversation with ${conversation.counterparty.fullName}`}>
      <header className="chat-thread-header">
        <ChatParticipant key={conversation.counterparty.avatarUrl} participant={conversation.counterparty} />
        <div>
          <h2 ref={heading} tabIndex={-1}>{conversation.counterparty.fullName}</h2>
          <p>{conversation.post.categoryNameEn} · {closed ? 'Read-only' : 'Active'}</p>
        </div>
      </header>
      {closed && <p className="chat-notice" role="status">
        {conversation.closedReason === 'completed' ? 'This job was completed. Chat history is read-only.'
          : conversation.closedReason === 'cancelled' ? 'This job was cancelled. Chat history is read-only.'
          : 'This conversation is closed. Chat history is read-only.'}
      </p>}
      {forbidden && <p className="chat-notice" role="alert">{describeChatError(failure, 'Messaging is unavailable.')}</p>}
      {history.isPending && <p role="status">Loading messages…</p>}
      {history.isError && <p role="alert">
        {describeChatError(history.error, history.isFetchNextPageError ? 'Could not load older messages.' : 'Could not load messages.')}{' '}
        <button type="button" disabled={history.isFetching} onClick={() => void (
          history.isFetchNextPageError ? history.fetchNextPage() : history.refetch()
        )}>Retry</button>
      </p>}
      {history.hasNextPage && <button type="button" disabled={history.isFetching}
        onClick={() => void history.fetchNextPage()}>
        {history.isFetchingNextPage ? 'Loading older messages…' : 'Load older messages'}
      </button>}
      {history.data && !history.isError && !messages.length && !unresolved.length && <p>No messages yet.</p>}
      {(messages.length > 0 || unresolved.length > 0) && <ol className="chat-timeline" aria-label="Messages">
        {messages.map(message => {
          const own = message.senderId === account.id
          return (
            <li key={message.id} className={own ? 'chat-message chat-message-own' : 'chat-message'}>
              <span className="chat-message-meta">{own ? 'You' : conversation.counterparty.fullName}</span>
              <p>{message.body}</p>
              <span className="chat-message-meta">
                <time dateTime={message.createdAt}>{dateTime.format(new Date(message.createdAt))}</time>
                {own && <span>{otherReadAt >= timeValue(message.createdAt) ? 'Seen' : 'Sent'}</span>}
              </span>
            </li>
          )
        })}
        {unresolved.map(item => (
          <li key={item.clientMessageId} className="chat-message chat-message-own">
            <span className="chat-message-meta">You</span>
            <p>{item.body}</p>
            {item.state === 'sending' ? <span className="chat-message-meta" role="status">Sending…</span>
              : <div>
                {chatStatus(item.error) !== 403 && <span role="alert">{describeChatError(item.error, 'Could not confirm this message.')}</span>}
                {!closed && !forbidden && <button type="button" disabled={cooldown.blocked}
                  onClick={() => send.mutate(item)}>Retry message</button>}
              </div>}
          </li>
        ))}
      </ol>}
      <div className="chat-typing" role="status" aria-live="polite">
        {!closed && typingUserId === conversation.counterparty.id ? `${conversation.counterparty.fullName} is typing…` : ''}
      </div>
      {readError && chatStatus(readError) !== 429 && <p role="status">Could not update the conversation’s read status.</p>}
      {cooldown.blocked && <p role="status">Try again in {cooldown.seconds} seconds.</p>}
      {!closed && !forbidden && !writeBlocked && history.data && <form className="chat-composer" onSubmit={event => {
        event.preventDefault()
        submit()
      }}>
        <label>
          Message
          <textarea value={draft} rows={3} aria-invalid={!!validation}
            onChange={event => {
              setDraft(event.target.value)
              setValidation('')
              updateTyping(Boolean(event.target.value.trim()))
            }}
            onBlur={stopTyping}
            onKeyDown={event => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              submit()
            }} />
        </label>
        {validation && <p role="alert">{validation}</p>}
        <button type="submit" disabled={cooldown.blocked || !draft.trim()}>Send</button>
      </form>}
    </section>
  )
}
