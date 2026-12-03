import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { RegisterForm } from '../../features/auth/components/RegisterForm'
import { getClientReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'

export function ClientRegisterPage() {
  const session = useSession()
  const { state } = useLocation()

  return (
    <>
      <h1 className="auth-title">أهلاً بك في أبشر !</h1>
      <p className="auth-subtitle">اكتشف الخدمات، وأنجز احتياجاتك اليومية بسهولة وراحة.</p>
      <RegisterForm role="client" returnTo={getClientReturnTo(state?.returnTo)} disabled={isSessionBusy(session)} />
    </>
  )
}
