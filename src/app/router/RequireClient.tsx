import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { restoreSession } from '../../features/auth/session'
import { useSession } from '../providers/session'

export function RequireClient() {
  const session = useSession()
  const location = useLocation()

  if (session.status === 'loading') {
    return <main><p role="status">Checking your session…</p></main>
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

  if (session.status === 'guest') {
    return <Navigate to="/login" replace state={{ returnTo }} />
  }

  if (session.user.role !== 'client') {
    return <Navigate to="/access-denied" replace />
  }

  return <Outlet />
}
