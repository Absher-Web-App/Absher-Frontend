import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { appConfig } from '../../app/config'
import { useSession } from '../../app/providers/session'
import { useRetryAfter } from '../../shared/api/useRetryAfter'
import { useLang } from '../../shared/i18n/i18n'
import { getSessionRevision } from '../auth/session'
import { useRealtime } from '../realtime/useRealtime'
import { bellIconPath, notificationDestination, notificationPresentation } from './notifications.presentation'
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from './notifications.queries'
import type { NotificationItem, NotificationsAccount } from './notifications.types'
import './NotificationsBell.css'

const pageSize = 10

function NotificationIcon({ size, path }: { size: number; path: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

function NotificationRow({ item, onOpen }: { item: NotificationItem; onOpen: (item: NotificationItem) => void }) {
  const { tr, locale } = useLang()
  const formatDate = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }), [locale])
  const { label, iconPath } = notificationPresentation(item.type)
  return (
    <li data-unread={!item.isRead}>
      <button className="notifications-row" type="button" onClick={() => onOpen(item)}>
        <span className="notifications-meta">
          <span className="notifications-kind"><NotificationIcon size={15} path={iconPath} />{label}</span>
          <span>{item.isRead ? tr('مقروء', 'Read') : tr('غير مقروء', 'Unread')}</span>
        </span>
        <strong>{item.title}</strong>
        <span>{item.body}</span>
        <time dateTime={item.createdAt}>{formatDate.format(new Date(item.createdAt))}</time>
      </button>
    </li>
  )
}

function Inbox({ account }: { account: NotificationsAccount }) {
  const navigate = useNavigate()
  const { tr } = useLang()
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  const panelId = useId()
  const headingId = useId()
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [toast, setToast] = useState<NotificationItem | null>(null)
  const { subscribeToNotifications } = useRealtime()
  const inbox = useNotifications(account, { page, limit: pageSize, unreadOnly })
  const read = useMarkNotificationRead(account)
  const readAll = useMarkAllNotificationsRead(account)
  const inboxCooldown = useRetryAfter(inbox.error)
  const readAllCooldown = useRetryAfter(readAll.error)
  const unread = inbox.data?.unreadCount ?? 0

  const showLiveNotification = useEffectEvent((item: NotificationItem) => {
    if (!open) setToast(item)
  })
  useEffect(() => subscribeToNotifications(item => showLiveNotification(item)), [subscribeToNotifications])

  function closePanel() {
    setOpen(false)
    trigger.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    panel.current?.focus()
    function dismissOutside(event: MouseEvent) {
      if (container.current && !event.composedPath().includes(container.current)) closePanel()
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closePanel()
      }
    }
    document.addEventListener('click', dismissOutside, true)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('click', dismissOutside, true)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [open])

  function selectFilter(next: boolean) {
    if (next === unreadOnly) return
    setUnreadOnly(next)
    setPage(1)
  }

  function openNotification(item: NotificationItem) {
    if (!item.isRead && (!read.isPending || read.variables !== item.id)) read.mutate(item.id)
    setToast(null)
    closePanel()
    void navigate(notificationDestination(account.role, item))
  }

  const pageData = inbox.isError || inbox.isPlaceholderData ? undefined : inbox.data
  const nextAvailable = !!pageData && pageData.total > pageData.page * pageData.limit

  return (
    <div className="notifications" ref={container}>
      <button ref={trigger} className="notifications-bell" type="button"
        aria-label={unread ? tr(`الإشعارات (${unread} غير مقروءة)`, `Notifications (${unread} unread)`) : tr('الإشعارات', 'Notifications')}
        aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (open) {
            closePanel()
          } else {
            setToast(null)
            setOpen(true)
            void inbox.refetch({ cancelRefetch: false })
          }
        }}>
        <span key={`ring-${toast?.id ?? 'idle'}`} className="notifications-bell-icon" data-ringing={unread > 0 || undefined}>
          <NotificationIcon size={22} path={bellIconPath} />
        </span>
        {unread > 0 && <span key={toast?.id} className="notifications-count"
          data-live={!!toast} aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && <section ref={panel} id={panelId} className="notifications-panel"
        role="dialog" aria-labelledby={headingId} tabIndex={-1}>
        <header className="notifications-header">
          <h2 id={headingId}>{tr('الإشعارات', 'Notifications')}</h2>
          <button type="button" disabled={unread === 0 || read.isPending || readAll.isPending || readAllCooldown.blocked}
            onClick={() => readAll.mutate()}>{tr('تحديد الكل كمقروء', 'Mark all as read')}</button>
          <div className="notifications-filters" role="group" aria-label={tr('تصفية الإشعارات', 'Filter notifications')}>
            <button type="button" aria-pressed={!unreadOnly} onClick={() => selectFilter(false)}>{tr('الكل', 'All')}</button>
            <button type="button" aria-pressed={unreadOnly} onClick={() => selectFilter(true)}>{tr('غير المقروءة فقط', 'Unread only')}</button>
          </div>
        </header>
        {read.isError && <p role="alert">{tr('تعذّر تحديد الإشعار كمقروء. اختره مجددًا للمحاولة.', 'Could not mark the notification as read. Select it to try again.')}</p>}
        {readAll.isError && <p role="alert">{tr('تعذّر تحديد كل الإشعارات كمقروءة. حاول مجددًا.', 'Could not mark all notifications as read. Try again.')}</p>}
        {readAllCooldown.blocked && <p role="status">{tr(`حاول مجددًا بعد ${readAllCooldown.seconds} ثانية.`, `Try again in ${readAllCooldown.seconds} seconds.`)}</p>}
        {inbox.isError ? (
          <div className="notifications-feedback">
            <p role="alert">{tr('تعذّر تحميل الإشعارات.', 'Could not load notifications.')}</p>
            {inboxCooldown.blocked && <p role="status">{tr(`حاول مجددًا بعد ${inboxCooldown.seconds} ثانية.`, `Try again in ${inboxCooldown.seconds} seconds.`)}</p>}
            <button type="button" disabled={inbox.isFetching || inboxCooldown.blocked}
              onClick={() => void inbox.refetch()}>{tr('إعادة المحاولة', 'Try again')}</button>
          </div>
        ) : !pageData ? (
          <p role="status">{tr('جارٍ تحميل الإشعارات…', 'Loading notifications…')}</p>
        ) : pageData.data.length === 0 ? (
          <p>{page > 1 ? tr('لا توجد إشعارات في هذه الصفحة.', 'No notifications on this page.')
            : unreadOnly ? tr('لا توجد إشعارات غير مقروءة.', 'No unread notifications.')
              : tr('لا توجد إشعارات بعد.', 'No notifications yet.')}</p>
        ) : (
          <ul className="notifications-list">
            {pageData.data.map(item => <NotificationRow key={item.id} item={item} onOpen={openNotification} />)}
          </ul>
        )}
        {pageData && (page > 1 || nextAvailable) && <footer className="notifications-pages">
          <button type="button" disabled={page === 1} onClick={() => setPage(current => current - 1)}>{tr('السابق', 'Previous')}</button>
          <span>{tr('صفحة', 'Page')} {page}</span>
          <button type="button" disabled={!nextAvailable} onClick={() => setPage(current => current + 1)}>{tr('التالي', 'Next')}</button>
        </footer>}
      </section>}
      <div className={toast ? 'notifications-toast' : undefined}>
        <div role="status" aria-live="polite" aria-atomic="true">
          {toast && <><strong>{toast.title}</strong><p>{toast.body}</p></>}
        </div>
        {toast && <div className="notifications-toast-actions">
          <button type="button" onClick={() => openNotification(toast)}>{tr('عرض الإشعار', 'View notification')}</button>
          <button type="button" onClick={() => {
            setToast(null)
            trigger.current?.focus()
          }}>{tr('إغلاق', 'Dismiss')}</button>
        </div>}
      </div>
    </div>
  )
}

export function NotificationsBell() {
  const session = useSession()
  if ((appConfig.useMockApi && !import.meta.env.DEV) || session.status !== 'authenticated' || session.user.role === 'admin') return null
  return <Inbox key={getSessionRevision()} account={{ id: session.user.id, role: session.user.role }} />
}
