import { Navigate, useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { AuthForm } from '../../features/auth/components/AuthForm'
import { getRoleHome, getRoleReturnTo } from '../../features/auth/returnTo'

export function LoginPage() {
  const session = useSession()
  const { state } = useLocation()

  if (session.status === 'authenticated') {
    const destination = getRoleReturnTo(state?.returnTo, session.user.role) ?? getRoleHome(session.user.role)
    return <Navigate to={destination} replace />
  }

  return (
    <>
      <h1>Log in</h1>
      {state?.registered === true && <p role="status">Account created. Log in to continue.</p>}
      {session.status === 'loading' ? (
        <p role="status">Checking your session…</p>
      ) : (
        <AuthForm
          initialEmail={typeof state?.email === 'string' ? state.email : undefined}
          disabled={session.status === 'guest' && session.logout === 'pending'}
        />
      )}
    </>
  )
}
