import { Navigate, useLocation } from 'react-router'
import { ResetPasswordForm } from '../../features/auth/components/ResetPasswordForm'
import { getAuthReturnTo } from '../../features/auth/returnTo'
import { useLang } from '../../shared/i18n/i18n'

export function ResetPasswordPage() {
  const { tr } = useLang()
  const { state } = useLocation()
  const returnTo = getAuthReturnTo(state?.returnTo)

  // The reset token lives only in navigation state, never in the URL.
  if (typeof state?.resetToken !== 'string' || !state.resetToken) {
    return <Navigate to="/forgot-password" replace state={{ returnTo }} />
  }

  return (
    <>
      <h1 className="auth-title">{tr('تعيين كلمة السر', 'Set a new password')}</h1>
      <ResetPasswordForm resetToken={state.resetToken} returnTo={returnTo} />
    </>
  )
}
