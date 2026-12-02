import { useLocation } from 'react-router'
import { getProviderReturnTo } from '../../features/auth/returnTo'
import { useSession } from '../../app/providers/session'
import { RegisterForm } from '../../features/auth/components/RegisterForm'
import { isSessionBusy } from '../../features/auth/session'

export function ProviderRegisterPage() {
  const session = useSession()
  const { state } = useLocation()

  return (
    <>
      <h1 className="auth-title">أهلاً بك في أبشر !</h1>
      <RegisterForm role="provider" returnTo={getProviderReturnTo(state?.returnTo)} disabled={isSessionBusy(session)} />
    </>
  )
}
