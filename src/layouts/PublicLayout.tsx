import { Link, Outlet, useLocation } from 'react-router'
import { useSession } from '../app/providers/session'
import { SignOutButton } from '../features/auth/components/SignOutButton'
import { getClientReturnTo } from '../features/auth/returnTo'

export function PublicLayout() {
  const session = useSession()
  const { state } = useLocation()
  const authState = { returnTo: getClientReturnTo(state?.returnTo) }

  return (
    <>
      <nav aria-label="Public navigation">
        <ul>
          <li><Link to="/">Home</Link></li>
          {session.status === 'authenticated' ? (
            <li><SignOutButton /></li>
          ) : (
            <>
              <li><Link to="/login" state={authState}>Log in</Link></li>
              <li><Link to="/register/client" state={authState}>Register as a client</Link></li>
            </>
          )}
        </ul>
      </nav>
      <main>
        {session.status === 'guest' && session.logout === 'pending' && <p role="status">Logging out…</p>}
        {session.status === 'guest' && session.logout === 'failed' && (
          <p role="alert">You were logged out locally. The gateway could not confirm logout.</p>
        )}
        <Outlet />
      </main>
    </>
  )
}
