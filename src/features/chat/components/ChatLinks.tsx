import { z } from 'zod'
import { appConfig } from '../../../app/config'
import { useLang } from '../../../shared/i18n/i18n'
import { getSessionRevision } from '../../auth/session'
import { useChatAccount, useConversationByPost } from '../chat.queries'
import { describeChatError } from '../chat.api'
import type { ChatAccount } from '../chat.types'
import { ChatThread } from './ChatThread'
import './Chat.css'

/*
 * The chat lives inside its service: the client reads it on the request page and the provider on
 * the job page. It appears once an offer is accepted (the backend opens the conversation then),
 * and stays readable after the job ends.
 */

export const postChatAnchor = 'post-chat'

const ChatIcon = () => (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 5h16v11H9l-5 4Z" /><path d="M8 9.5h8M8 12.5h5" />
  </svg>
)

function PostChatSection({ account, postId }: { account: ChatAccount; postId: string }) {
  const query = useConversationByPost(account, postId)
  const { tr } = useLang()
  if (query.isError) return <p className="alert alert--error" role="alert">
    {describeChatError(query.error, tr('تعذّر تحميل المحادثة.', 'Could not load the chat.'))}{' '}
    <button type="button" className="chat-link-button" disabled={query.isFetching} onClick={() => void query.refetch()}>{tr('إعادة المحاولة', 'Try again')}</button>
  </p>
  const conversation = query.data
  if (!conversation) return null
  const other = account.role === 'client' ? tr('المزوّد', 'the provider') : tr('العميل', 'the client')
  return (
    <section id={postChatAnchor} className="post-chat" aria-labelledby={`${postChatAnchor}-title`}>
      <h2 id={`${postChatAnchor}-title`} className="post-chat-title">
        {tr(`تواصل مع ${other} في محادثة فورية :`, `Chat with ${other} in real time:`)}
      </h2>
      <ChatThread account={account} conversation={conversation} />
    </section>
  )
}

/** A link that jumps to the chat further down the page, with the unread count. Shown once the chat exists. */
function PostChatJumpLink({ account, postId }: { account: ChatAccount; postId: string }) {
  const conversation = useConversationByPost(account, postId).data
  const { tr } = useLang()
  if (!conversation) return null
  const unread = conversation.unreadCount
  return (
    <a className="landing-button landing-button-green chat-entry-button" href={`#${postChatAnchor}`}>
      <ChatIcon />{tr('المحادثة', 'Chat')}
      {unread > 0 && <span className="chat-nav-count" aria-label={tr(`${unread} غير مقروءة`, `${unread} unread`)}>{unread}</span>}
    </a>
  )
}

// Demo posts use readable IDs; the gateway always uses UUIDs.
const validPostId = (postId: string) => z.uuid().safeParse(postId).success || (import.meta.env.DEV && appConfig.useMockApi && postId.length > 0)

/** The post's chat, shown inside the service page once an offer is accepted. */
export function PostChat({ postId }: { postId: string }) {
  const account = useChatAccount()
  return account && validPostId(postId)
    ? <PostChatSection key={`${getSessionRevision()}:${postId}`} account={account} postId={postId} /> : null
}

export function PostChatJump({ postId }: { postId: string }) {
  const account = useChatAccount()
  return account && validPostId(postId)
    ? <PostChatJumpLink key={`${getSessionRevision()}:${postId}`} account={account} postId={postId} /> : null
}
