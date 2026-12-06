import type { Lang } from '../../shared/i18n/i18n'
import type { NotificationItem } from './notifications.types'

const categoryNames: Record<string, string> = {
  'Car Wash': 'غسيل السيارة', Shopping: 'التسوق', Delivery: 'التوصيل', Pickup: 'الاستلام', Waiting: 'الانتظار',
}

// Existing inbox records contain the rendered gateway message, including event details.
export function notificationContent(item: Pick<NotificationItem, 'type' | 'title' | 'body'>, lang: Lang) {
  const { title, body } = item
  if (lang === 'en' || (/\p{Script=Arabic}/u.test(title) && /\p{Script=Arabic}/u.test(body))) return { title, body }
  const category = body.match(/(?:on|for|about) your (.+) request\.$/)?.[1]
  const request = category ? `طلبك لخدمة ${categoryNames[category] ?? category}` : 'طلبك'
  switch (item.type) {
    case 'offer.created': {
      const amount = body.match(/new offer of ([\d.,]+) SYP/)?.[1]
      return { title: 'عرض جديد على طلبك', body: `وصلك عرض جديد${amount ? ` بقيمة ${amount} ل.س.` : ''} بخصوص ${request}.` }
    }
    case 'offer.accepted':
      return { title: 'تم قبول عرضك', body: 'وافق العميل على العرض الذي قدّمته.' }
    case 'provider.departed':
      return { title: 'مزوّد الخدمة في الطريق', body: `مزوّد الخدمة في طريقه إليك لتنفيذ ${request}.` }
    case 'post.cancelled':
      return { title: 'تم إلغاء الطلب', body: 'ألغى العميل طلب الخدمة.' }
    case 'job.completed':
      return { title: 'اكتملت المهمة', body: 'أكّد العميل اكتمال المهمة.' }
    case 'provider.verification_updated': {
      const heading = 'تحديث توثيق الحساب'
      if (body.startsWith('Your provider verification was rejected.')) {
        const reason = body.split(' Reason: ').slice(1).join(' Reason: ')
        return { title: heading, body: `رُفض طلب توثيق حسابك.${reason ? ` السبب: ${reason}` : ''}` }
      }
      return { title: heading, body: body === 'Your provider verification was approved.'
        ? 'تمت الموافقة على طلب توثيق حسابك.' : 'تم تحديث حالة توثيق حسابك.' }
    }
    case 'chat.message_received': {
      const sender = body.match(/^(.+) sent you a message about /)?.[1]
      return { title: 'رسالة جديدة', body: sender && sender !== 'Your counterparty'
        ? `أرسل لك ${sender} رسالة بخصوص ${request}.` : `وصلتك رسالة جديدة بخصوص ${request}.` }
    }
    default:
      return { title, body }
  }
}
