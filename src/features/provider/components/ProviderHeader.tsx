import { BriefcaseIcon, HomeIcon, SearchIcon, TagIcon } from '../../../layouts/PageParts'
import { useLang } from '../../../shared/i18n/i18n'
import { AccountHeader, type AccountNavItem } from '../../landing/components/AccountHeader'
import { useOwnProviderProfile } from '../profile/profile.queries'

/** Header for signed-in providers. */
export function ProviderHeader() {
  const { tr } = useLang()
  const profile = useOwnProviderProfile().query.data
  const providerNav: AccountNavItem[] = [
    { to: '/provider', label: tr('لوحتي', 'Dashboard'), end: true, icon: <HomeIcon /> },
    { to: '/provider/posts', label: tr('الطلبات المفتوحة', 'Open requests'), end: true, icon: <SearchIcon /> },
    { to: '/provider/offers', label: tr('عروضي', 'My offers'), end: true, icon: <TagIcon /> },
    { to: '/provider/jobs', label: tr('أعمالي', 'My jobs'), end: false, icon: <BriefcaseIcon /> },
  ]
  return (
    <AccountHeader id="provider-nav" label={tr('تنقل مزود الخدمة', 'Provider navigation')} items={providerNav}
      profileLinks={{ wallet: '/provider/earnings', profile: '/provider/profile' }}
      summary={{ name: profile?.displayName, avatarUrl: profile?.photoUrl, roleLabel: tr('مزوّد خدمة', 'Service provider') }} />
  )
}
