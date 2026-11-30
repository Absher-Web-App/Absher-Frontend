import { Navigate, useLocation } from 'react-router'
import { ResetPasswordForm } from '../../features/auth/components/ResetPasswordForm'
import { getClientReturnTo } from '../../features/auth/returnTo'

export function ResetPasswordPage() {
  const { state } = useLocation()
  const returnTo = getClientReturnTo(state?.returnTo)

  // The reset token lives only in navigation state, never in the URL.
  if (typeof state?.resetToken !== 'string' || !state.resetToken) {
    return <Navigate to="/forgot-password" replace state={{ returnTo }} />
  }

  return (
    <>
      <h1 className="auth-title">تعيين كلمة السر</h1>
      <ResetPasswordForm resetToken={state.resetToken} returnTo={returnTo} />
    </>
  )
}
