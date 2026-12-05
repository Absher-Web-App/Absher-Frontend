import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { ForgotPasswordForm } from '../../features/auth/components/ForgotPasswordForm'
import { getAuthReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'
import { useLang } from '../../shared/i18n/i18n'

export function ForgotPasswordPage() {
  const { tr } = useLang()
  const session = useSession()
  const { state } = useLocation()

  return (
    <>
      <h1 className="auth-title">{tr('إعادة تعيين كلمة السر', 'Reset your password')}</h1>
      <ForgotPasswordForm
        initialEmail={typeof state?.email === 'string' ? state.email : undefined}
        returnTo={getAuthReturnTo(state?.returnTo)}
        disabled={isSessionBusy(session)}
      />
    </>
  )
}
