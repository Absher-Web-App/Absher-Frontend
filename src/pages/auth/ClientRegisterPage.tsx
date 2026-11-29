import { Navigate, useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { AuthForm } from '../../features/auth/components/AuthForm'
import { getClientReturnTo } from '../../features/auth/returnTo'

export function ClientRegisterPage() {
  const session = useSession()
  const { state } = useLocation()
  const returnTo = getClientReturnTo(state?.returnTo)

  if (session.status === 'authenticated') {
    return <Navigate to={session.user.role === 'client' ? returnTo ?? '/client' : '/access-denied'} replace />
  }

  return (
    <>
      <h1>Register as a client</h1>
      <AuthForm
        registering
        returnTo={returnTo}
        disabled={session.status === 'loading' || (session.status === 'guest' && session.logout === 'pending')}
      />
    </>
  )
}
