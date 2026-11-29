import { Navigate, useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { AuthForm } from '../../features/auth/components/AuthForm'
import { getClientReturnTo } from '../../features/auth/returnTo'

export function LoginPage() {
  const session = useSession()
  const { state } = useLocation()
  const returnTo = getClientReturnTo(state?.returnTo)

  if (session.status === 'authenticated') {
    return <Navigate to={session.user.role === 'client' ? returnTo ?? '/client' : '/access-denied'} replace />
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
