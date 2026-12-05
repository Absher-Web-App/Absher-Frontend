import { useState } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { restoreSession } from '../../features/auth/session'
import type { Role } from '../../features/auth/auth.types'
import { useSession } from '../providers/session'
import { PageSkeleton } from '../../shared/ui/Skeleton'
import { useLang } from '../../shared/i18n/i18n'

export function RequireRole({ role }: { role: Role }) {
  const { tr } = useLang()
  const session = useSession()
  const location = useLocation()
  // True once this guard has shown a signed-in page. A sign-out while it is open leads home;
  // a guest who arrives later (e.g. through "اطلب خدمة") is asked to log in instead.
  const [wasSignedIn, setWasSignedIn] = useState(session.status === 'authenticated')
  if (session.status === 'authenticated' && !wasSignedIn) setWasSignedIn(true)

  if (session.status === 'loading') {
    return <PageSkeleton label={tr('جارٍ التحقق من جلستك…', 'Checking your session…')} />
  }

  const returnTo = location.pathname + location.search + location.hash
  if (session.status === 'unavailable') {
    return (
      <main>
        <p className="alert alert--error" role="alert">{tr('تعذّر التحقق من جلستك.', 'We could not check your session.')}</p>
        <button type="button" onClick={() => { void restoreSession() }}>{tr('إعادة المحاولة', 'Try again')}</button>{' '}
        <Link to="/login" state={{ returnTo }}>{tr('تسجيل الدخول', 'Log in')}</Link>
      </main>
    )
  }

  // Signing out leads to the landing page. An expired session, or a guest opening a private
  // page, goes to login. The logout flag stays on the finished state: a fast logout can skip
  // the pending render.
  if (session.status === 'guest') {
    return session.logout && wasSignedIn
      ? <Navigate to="/" replace />
      : <Navigate to="/login" replace state={{ returnTo }} />
  }

  if (session.user.role !== role) {
    return <Navigate to="/access-denied" replace />
  }

  return <Outlet />
}
