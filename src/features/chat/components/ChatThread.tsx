import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { appConfig } from '../../../app/config'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { useLang } from '../../../shared/i18n/i18n'
import { chatStatus, describeChatError } from '../chat.api'
import { useChatOutbox, useMessages, useSendMessage } from '../chat.queries'
import { canSendInConversation, categoryName, compareMessages, ownReadAt, timeValue } from '../chat.rules'
import { sendMessageSchema, type ChatAccount, type Conversation, type Message } from '../chat.types'
import { registerChatView } from '../chat.view'
import { useAutoRead } from '../useAutoRead'
import sendIcon from '../../../assets/client/icon-send.svg'
import { useChatTyping } from '../useChatTyping'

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

export function ChatParticipant({ participant, size = 44 }: { participant: Conversation['counterparty']; size?: number }) {
  const [failed, setFailed] = useState(false)
  const src = avatarSource(participant.avatarUrl)
  const initials = participant.fullName.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('')
  return src && !failed
    ? <img className="chat-avatar" src={src} alt="" width={size} height={size} style={{ width: size, height: size }}
      loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    : <span className="chat-avatar" style={{ width: size, height: size }} aria-hidden="true">{initials}</span>
}

function Svg({ children, size = 20, className }: { children: ReactNode; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
  )
}

/* Send icon from the design, used as is in both languages. */
const SendIcon = () => <img src={sendIcon} width={18} height={18} alt="" decoding="async" />
const CheckIcon = ({ double }: { double: boolean }) => (
  <Svg size={16}>{double ? <><path d="m2 13 4 4 9-10" /><path d="m11 16 1 1 9-10" /></> : <path d="m5 13 4 4 10-10" />}</Svg>
)
const InfoIcon = () => <Svg size={16}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Svg>
const LockIcon = () => <Svg size={18}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Svg>

function dayKey(value: string) {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function dayLabel(value: string, dayFormat: Intl.DateTimeFormat, tr: <T>(ar: T, en: T) => T) {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date(today.getTime() - 86_400_000)
  if (dayKey(value) === dayKey(today.toISOString())) return tr('اليوم', 'Today')
  if (dayKey(value) === dayKey(yesterday.toISOString())) return tr('أمس', 'Yesterday')
  return dayFormat.format(date)
}

export function ChatThread({ account, conversation }: { account: ChatAccount; conversation: Conversation }) {
  const { tr, lang, locale } = useLang()
  const timeFormat = useMemo(() => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }), [locale])
  const dayFormat = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }), [locale])
  const heading = useRef<HTMLHeadingElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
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
  const counterpartyRole = account.role === 'client' ? tr('مزوّد الخدمة', 'Service provider') : tr('العميل', 'Client')
  const typing = !closed && typingUserId === conversation.counterparty.id

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    return registerChatView(conversation.id)
  }, [conversation.id])
  useEffect(() => { if (closed || forbidden) stopTyping() }, [closed, forbidden, stopTyping])
  const readError = useAutoRead(account, conversation, messages, Boolean(history.data))

  // Keep the newest message in view when one arrives or is sent.
  const newest = unresolved.at(-1)?.clientMessageId ?? messages.at(-1)?.id
  useLayoutEffect(() => {
    const element = scroller.current
    if (element) element.scrollTop = element.scrollHeight
  }, [newest, typing])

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

  // A message row opens with its day when it is the first message of that day, like a messaging app.
  function separator(index: number) {
    const createdAt = messages[index].createdAt
    if (index > 0 && dayKey(messages[index - 1].createdAt) === dayKey(createdAt)) return null
    return <span className="chat-day"><span>{dayLabel(createdAt, dayFormat, tr)}</span></span>
  }

  return (
    <section className="chat-thread" aria-label={tr(`محادثة مع ${conversation.counterparty.fullName}`, `Chat with ${conversation.counterparty.fullName}`)}>
      <header className="chat-thread-header">
        <ChatParticipant key={conversation.counterparty.avatarUrl} participant={conversation.counterparty} />
        <div className="chat-thread-title">
          <h2 ref={heading} tabIndex={-1}>{conversation.counterparty.fullName}</h2>
          <p>
            {typing ? <span className="chat-thread-typing">{tr('يكتب الآن…', 'Typing…')}</span>
              : <>{counterpartyRole} · {categoryName(conversation, lang)}</>}
          </p>
        </div>
        {closed && <span className="chat-status" data-closed>{tr('مغلقة', 'Closed')}</span>}
      </header>
      <p className="chat-info">
        <InfoIcon />
        {closed ? tr('انتهت المهمة، ويمكنك قراءة سجل المحادثة.', 'The job is over. You can still read the chat history.')
          : tr('المحادثة متاحة أثناء التنفيذ وتُغلق تلقائيًا عند الانتهاء.', 'The chat is open while the job runs and closes automatically when it ends.')}
      </p>

      <div className="chat-scroll" ref={scroller}>
        {history.hasNextPage && <button type="button" className="chat-older" disabled={history.isFetching}
          onClick={() => void history.fetchNextPage()}>
          {history.isFetchingNextPage ? tr('جارٍ تحميل الرسائل الأقدم…', 'Loading older messages…') : tr('تحميل الرسائل الأقدم', 'Load older messages')}
        </button>}
        {history.isPending && <p className="chat-state" role="status">{tr('جارٍ تحميل الرسائل…', 'Loading messages…')}</p>}
        {history.isError && <p className="chat-state" role="alert">
          {describeChatError(history.error, history.isFetchNextPageError ? tr('تعذّر تحميل الرسائل الأقدم.', 'Could not load older messages.') : tr('تعذّر تحميل الرسائل.', 'Could not load messages.'))}{' '}
          <button type="button" className="chat-link-button" disabled={history.isFetching} onClick={() => void (
            history.isFetchNextPageError ? history.fetchNextPage() : history.refetch()
          )}>{tr('إعادة المحاولة', 'Try again')}</button>
        </p>}
        {history.data && !history.isError && !messages.length && !unresolved.length && (
          <div className="chat-empty-thread">
            <ChatParticipant participant={conversation.counterparty} size={72} />
            <p>{tr(`ابدأ المحادثة مع ${conversation.counterparty.fullName} لتنسيق تفاصيل المهمة.`, `Start chatting with ${conversation.counterparty.fullName} to arrange the job details.`)}</p>
          </div>
        )}
        {(messages.length > 0 || unresolved.length > 0) && <ol className="chat-timeline" aria-label={tr('الرسائل', 'Messages')}>
          {messages.map((message, index) => {
            const own = message.senderId === account.id
            const seen = otherReadAt >= timeValue(message.createdAt)
            return (
              <li key={message.id} className={own ? 'chat-message chat-message-own' : 'chat-message'}>
                {separator(index)}
                <div className="chat-bubble">
                  <span className="chat-sr">{own ? tr('أنت: ', 'You: ') : conversation.counterparty.fullName + ': '}</span>
                  <p>{message.body}</p>
                  <span className="chat-message-meta">
                    <time dateTime={message.createdAt}>{timeFormat.format(new Date(message.createdAt))}</time>
                    {own && <span className="chat-receipt" data-seen={seen || undefined}>
                      <CheckIcon double={seen} /><span className="chat-sr">{seen ? tr('تمت القراءة', 'Read') : tr('أُرسلت', 'Sent')}</span>
                    </span>}
                  </span>
                </div>
              </li>
            )
          })}
          {unresolved.map(item => (
            <li key={item.clientMessageId} className="chat-message chat-message-own" data-state={item.state}>
              <div className="chat-bubble">
                <span className="chat-sr">{tr('أنت: ', 'You: ')}</span>
                <p>{item.body}</p>
                {item.state === 'sending' ? <span className="chat-message-meta" role="status">{tr('جارٍ الإرسال…', 'Sending…')}</span>
                  : <div className="chat-message-failed">
                    {chatStatus(item.error) !== 403 && <span role="alert">{describeChatError(item.error, tr('تعذّر تأكيد إرسال هذه الرسالة.', 'Could not confirm this message was sent.'))}</span>}
                    {!closed && !forbidden && <button type="button" className="chat-link-button" disabled={cooldown.blocked}
                      onClick={() => send.mutate(item)}>{tr('إعادة الإرسال', 'Resend')}</button>}
                  </div>}
              </div>
            </li>
          ))}
        </ol>}
        <div className="chat-typing" role="status" aria-live="polite">
          {typing ? <span className="chat-typing-bubble"><i /><i /><i /><span className="chat-sr">{tr(`${conversation.counterparty.fullName} يكتب…`, `${conversation.counterparty.fullName} is typing…`)}</span></span> : ''}
        </div>
      </div>

      {closed && <p className="chat-notice" role="status">
        <LockIcon />
        {conversation.closedReason === 'completed' ? tr('اكتملت هذه المهمة. سجل المحادثة للقراءة فقط.', 'This job is complete. The chat history is read-only.')
          : conversation.closedReason === 'cancelled' ? tr('أُلغيت هذه المهمة. سجل المحادثة للقراءة فقط.', 'This job was cancelled. The chat history is read-only.')
          : tr('هذه المحادثة مغلقة. سجل المحادثة للقراءة فقط.', 'This chat is closed. The chat history is read-only.')}
      </p>}
      {forbidden && <p className="chat-notice" role="alert">{describeChatError(failure, tr('المراسلة غير متاحة.', 'Messaging is unavailable.'))}</p>}
      {readError && chatStatus(readError) !== 429 && <p className="chat-hint" role="status">{tr('تعذّر تحديث حالة القراءة.', 'Could not update the read status.')}</p>}
      {cooldown.blocked && <p className="chat-hint" role="status">{tr(`حاول مجددًا بعد ${cooldown.seconds} ثانية.`, `Try again in ${cooldown.seconds} seconds.`)}</p>}

      {!closed && !forbidden && !writeBlocked && history.data && <form className="chat-composer" onSubmit={event => {
        event.preventDefault()
        submit()
      }}>
        <label className="chat-composer-field">
          <span className="chat-sr">{tr('الرسالة', 'Message')}</span>
          <textarea value={draft} rows={1} placeholder={tr('اكتب رسالتك هنا', 'Write your message here')} aria-invalid={!!validation}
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
        <button type="submit" className="chat-send" aria-label={tr('إرسال', 'Send')} disabled={cooldown.blocked || !draft.trim()}>
          <SendIcon />
        </button>
        {validation && <p className="chat-composer-error" role="alert">{validation}</p>}
      </form>}
    </section>
  )
}
