import { HomeIcon, ReceiptIcon } from '../../../layouts/PageParts'
import { useLang } from '../../../shared/i18n/i18n'
import { HeartIcon } from '../favorites/FavoriteButton'
import { AccountHeader, type AccountNavItem } from '../../landing/components/AccountHeader'
import { useClientAccount } from '../profile/profile.queries'

const PlusIcon = () => (
  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" />
  </svg>
)

/** Header for signed-in clients. */
export function ClientHeader() {
  const { tr } = useLang()
  const account = useClientAccount().data
  const clientNav: AccountNavItem[] = [
    { to: '/client/home', label: tr('الرئيسية', 'Home'), end: true, icon: <HomeIcon /> },
    { to: '/client', label: tr('طلباتي', 'My requests'), end: true, icon: <ReceiptIcon /> },
    { to: '/client/posts/new', label: tr('إنشاء طلب', 'New request'), end: true, icon: <PlusIcon /> },
    { to: '/client/favorites', label: tr('المفضلة', 'Favorites'), end: true, icon: <HeartIcon size={22} /> },
  ]
  return (
    <AccountHeader id="client-nav" label={tr('تنقل العميل', 'Client navigation')} items={clientNav}
      profileLinks={{ wallet: '/client/payments', profile: '/client/profile' }}
      summary={{ name: account?.fullName, avatarUrl: account?.avatarUrl, roleLabel: tr('عميل', 'Client') }} />
  )
}
