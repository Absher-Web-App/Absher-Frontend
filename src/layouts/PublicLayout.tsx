import { Outlet } from 'react-router'
import { useSession } from '../app/providers/session'
import { ClientHeader } from '../features/client/home/ClientHeader'
import { LandingHeader } from '../features/landing/components/LandingHeader'
import { ProviderHeader } from '../features/provider/components/ProviderHeader'
import { AppShell } from './AppShell'

export function PublicLayout() {
  const session = useSession()
  const role = session.status === 'authenticated' ? session.user.role : null
  const header = role === 'provider' ? <ProviderHeader /> : role === 'client' ? <ClientHeader /> : <LandingHeader sectionBase="/" />

  return (
    <AppShell header={header}>
      <div className="landing-container">
        {session.status === 'guest' && session.logout === 'pending' && <p className="alert alert--loading" role="status">جارٍ تسجيل الخروج…</p>}
        {session.status === 'guest' && session.logout === 'failed' && (
          <p className="alert alert--warning" role="alert">تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.</p>
        )}
        <Outlet />
      </div>
    </AppShell>
  )
}
