import { Navigate, useLocation, useNavigate } from 'react-router'
import { requestPasswordReset, verifyPasswordResetCode } from '../../features/auth/auth.api'
import { VerifyCodeForm } from '../../features/auth/components/VerifyCodeForm'
import { getAuthReturnTo } from '../../features/auth/returnTo'

export function VerifyResetCodePage() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const returnTo = getAuthReturnTo(state?.returnTo)

  // The email lives only in navigation state, so a reload or direct visit restarts the flow.
  if (typeof state?.email !== 'string' || !state.email) {
    return <Navigate to="/forgot-password" replace state={{ returnTo }} />
  }
  const email: string = state.email

  return (
    <>
      <h1 className="auth-title">رمز التحقق</h1>
      <VerifyCodeForm
        label="أدخل رمز التحقق :"
        onVerify={async code => {
          const resetToken = await verifyPasswordResetCode({ email, code })
          navigate('/reset-password', { replace: true, state: { resetToken, returnTo } })
        }}
        onResend={() => requestPasswordReset(email)}
      />
    </>
  )
}
