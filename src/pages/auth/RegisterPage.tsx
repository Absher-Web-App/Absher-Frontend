import { Navigate, useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { AuthForm } from '../../features/auth/components/AuthForm'
import { getRoleHome, getRoleReturnTo } from '../../features/auth/returnTo'

export function RegisterPage({ role }: { role: 'client' | 'provider' }) {
  const session = useSession()
  const { state } = useLocation()

  if (session.status === 'authenticated') {
    const destination = getRoleReturnTo(state?.returnTo, session.user.role) ?? getRoleHome(session.user.role)
    return <Navigate to={destination} replace />
  }

  return (
    <>
      <h1>Register as a {role}</h1>
      <AuthForm
        registering
        registrationRole={role}
        returnTo={getRoleReturnTo(state?.returnTo, role)}
        disabled={session.status === 'loading' || (session.status === 'guest' && session.logout === 'pending')}
      />
    </>
  )
}
