import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { restoreSession } from '../../features/auth/session'
import type { Role } from '../../features/auth/auth.types'
import { useSession } from '../providers/session'
import { PageSkeleton } from '../../shared/ui/Skeleton'

export function RequireRole({ role }: { role: Role }) {
  const session = useSession()
  const location = useLocation()

  if (session.status === 'loading') {
    return <PageSkeleton label="جارٍ التحقق من جلستك…" />
  }

  const returnTo = location.pathname + location.search + location.hash
  if (session.status === 'unavailable') {
    return (
      <main>
        <p role="alert">We could not check your session.</p>
        <button type="button" onClick={() => { void restoreSession() }}>Try again</button>{' '}
        <Link to="/login" state={{ returnTo }}>Log in</Link>
      </main>
    )
  }

  // Signing out leads to the landing page. Only an expired session asks to log in again.
  if (session.status === 'guest') {
    return session.logout === 'pending'
      ? <Navigate to="/" replace />
      : <Navigate to="/login" replace state={{ returnTo }} />
  }

  if (session.user.role !== role) {
    return <Navigate to="/access-denied" replace />
  }

  return <Outlet />
}
