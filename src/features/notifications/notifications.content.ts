import type { Lang } from '../../shared/i18n/i18n'
import type { NotificationItem } from './notifications.types'

const categoryNames: Record<string, string> = {
  'Car Wash': 'غسيل السيارة', Shopping: 'التسوق', Delivery: 'التوصيل', Pickup: 'الاستلام', Waiting: 'الانتظار',
}

type NotificationText = Pick<NotificationItem, 'type' | 'title' | 'body'> & Partial<Pick<NotificationItem, 'actorName'>>

/** The user who triggered the notification: the gateway's actorName, or the sender named in a chat message. */
export function notificationActor({ type, body, actorName }: NotificationText): string | null {
  if (actorName?.trim()) return actorName.trim()
  if (type !== 'chat.message_received') return null
  const sender = body.match(/^(.+) sent you a message about /)?.[1]
  return sender && sender !== 'Your counterparty' ? sender : null
}

// Existing inbox records contain the rendered gateway message, including event details.
export function notificationContent(item: NotificationText, lang: Lang) {
  const { title, body } = item
  const actor = notificationActor(item)
  const category = body.match(/(?:on|for|about) your (.+) request\.$/)?.[1]

  if (lang === 'en') {
    if (!actor) return { title, body }
    const request = category ? `your ${category} request` : 'your request'
    switch (item.type) {
      case 'offer.created': {
        const amount = body.match(/new offer of ([\d.,]+) SYP/)?.[1]
        return { title, body: `${actor} sent you a new offer${amount ? ` of ${amount} SYP` : ''} on ${request}.` }
      }
      case 'offer.accepted':
        return { title, body: `${actor} accepted your offer.` }
      case 'provider.departed':
        return { title, body: `${actor} is on the way to you for ${request}.` }
      case 'post.cancelled':
        return { title, body: `${actor} cancelled the service request.` }
      case 'job.completed':
        return { title, body: `${actor} confirmed the job is complete.` }
      case 'chat.message_received':
        return { title, body: `${actor} sent you a message about ${request}.` }
      default:
        return { title, body }
    }
  }

  if (!actor && /\p{Script=Arabic}/u.test(title) && /\p{Script=Arabic}/u.test(body)) return { title, body }
  const request = category ? `طلبك لخدمة ${categoryNames[category] ?? category}` : 'طلبك'
  switch (item.type) {
    case 'offer.created': {
      const amount = body.match(/new offer of ([\d.,]+) SYP/)?.[1]
      const value = amount ? ` بقيمة ${amount} ل.س.` : ''
      return { title: 'عرض جديد على طلبك', body: actor
        ? `أرسل لك ${actor} عرضًا جديدًا${value} بخصوص ${request}.`
        : `وصلك عرض جديد${value} بخصوص ${request}.` }
    }
    case 'offer.accepted':
      return { title: 'تم قبول عرضك', body: actor ? `قبل ${actor} عرضك.` : 'وافق العميل على العرض الذي قدّمته.' }
    case 'provider.departed':
      return { title: 'مزوّد الخدمة في الطريق', body: `${actor ?? 'مزوّد الخدمة'} في طريقه إليك لتنفيذ ${request}.` }
    case 'post.cancelled':
      return { title: 'تم إلغاء الطلب', body: `ألغى ${actor ?? 'العميل'} طلب الخدمة.` }
    case 'job.completed':
      return { title: 'اكتملت المهمة', body: `أكّد ${actor ?? 'العميل'} اكتمال المهمة.` }
    case 'provider.verification_updated': {
      const heading = 'تحديث توثيق الحساب'
      if (body.startsWith('Your provider verification was rejected.')) {
        const reason = body.split(' Reason: ').slice(1).join(' Reason: ')
        return { title: heading, body: `رُفض طلب توثيق حسابك.${reason ? ` السبب: ${reason}` : ''}` }
      }
      return { title: heading, body: body === 'Your provider verification was approved.'
        ? 'تمت الموافقة على طلب توثيق حسابك.' : 'تم تحديث حالة توثيق حسابك.' }
    }
    case 'chat.message_received':
      return { title: 'رسالة جديدة', body: actor
        ? `أرسل لك ${actor} رسالة بخصوص ${request}.` : `وصلتك رسالة جديدة بخصوص ${request}.` }
    default:
      return { title, body }
  }
}
