import { AccountHeader, type AccountNavItem } from '../../landing/components/AccountHeader'

const providerNav: AccountNavItem[] = [
  { to: '/provider', label: 'لوحتي', end: true },
  { to: '/provider/posts', label: 'الطلبات المفتوحة', end: true },
  { to: '/provider/offers', label: 'عروضي', end: true },
  { to: '/provider/jobs', label: 'أعمالي', end: false },
  { to: '/provider/earnings', label: 'الأرباح', end: true },
  { to: '/provider/profile', label: 'ملفي', end: true },
]

/** Header for signed-in providers. */
export function ProviderHeader() {
  return <AccountHeader id="provider-nav" label="تنقل مزود الخدمة" items={providerNav} />
}
