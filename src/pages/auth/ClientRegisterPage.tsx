import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { ClientRegisterForm } from '../../features/auth/components/ClientRegisterForm'
import { getClientReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'

export function ClientRegisterPage() {
  const session = useSession()
  const { state } = useLocation()

  return (
    <>
      <h1 className="auth-title">أهلاً بك في أبشر !</h1>
      <ClientRegisterForm returnTo={getClientReturnTo(state?.returnTo)} disabled={isSessionBusy(session)} />
    </>
  )
}
