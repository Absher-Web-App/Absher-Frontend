import { AccountHeader, type AccountNavItem } from '../../landing/components/AccountHeader'

const clientNav: AccountNavItem[] = [
  { to: '/client/home', label: 'الرئيسية', end: true },
  { to: '/client', label: 'طلباتي', end: true },
  { to: '/client/posts/new', label: 'إنشاء طلب', end: true },
  { to: '/client/payments', label: 'سجلات الدفع', end: false },
]

/** Header for signed-in clients. */
export function ClientHeader() {
  return <AccountHeader id="client-nav" label="تنقل العميل" items={clientNav} />
}
