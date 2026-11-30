import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { ForgotPasswordForm } from '../../features/auth/components/ForgotPasswordForm'
import { getClientReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'

export function ForgotPasswordPage() {
  const session = useSession()
  const { state } = useLocation()

  return (
    <>
      <h1 className="auth-title">إعادة تعيين كلمة السر</h1>
      <ForgotPasswordForm
        initialEmail={typeof state?.email === 'string' ? state.email : undefined}
        returnTo={getClientReturnTo(state?.returnTo)}
        disabled={isSessionBusy(session)}
      />
    </>
  )
}
