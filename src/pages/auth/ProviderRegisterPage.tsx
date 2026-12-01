import { useSession } from '../../app/providers/session'
import { RegisterForm } from '../../features/auth/components/RegisterForm'
import { isSessionBusy } from '../../features/auth/session'

export function ProviderRegisterPage() {
  const session = useSession()

  return (
    <>
      <h1 className="auth-title">انضم كمزود خدمة</h1>
      <RegisterForm role="provider" disabled={isSessionBusy(session)} />
    </>
  )
}
