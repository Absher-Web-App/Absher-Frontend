import { Outlet } from 'react-router'
import { useSession } from '../app/providers/session'
import { ClientHeader } from '../features/client/home/ClientHeader'
import { LandingHeader } from '../features/landing/components/LandingHeader'
import { ProviderHeader } from '../features/provider/components/ProviderHeader'
import { AppShell } from './AppShell'
import { useLang } from '../shared/i18n/i18n'

export function PublicLayout() {
  const { tr } = useLang()
  const session = useSession()
  const role = session.status === 'authenticated' ? session.user.role : null
  const header = role === 'provider' ? <ProviderHeader /> : role === 'client' ? <ClientHeader /> : <LandingHeader sectionBase="/" />

  return (
    <AppShell header={header}>
      <div className="landing-container">
        {session.status === 'guest' && session.logout === 'pending' && <p className="alert alert--loading" role="status">{tr('جارٍ تسجيل الخروج…', 'Signing out…')}</p>}
        {session.status === 'guest' && session.logout === 'failed' && (
          <p className="alert alert--warning" role="alert">
            {tr('تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.', 'You were signed out on this device, but the server could not confirm it.')}
          </p>
        )}
        <Outlet />
      </div>
    </AppShell>
  )
}
