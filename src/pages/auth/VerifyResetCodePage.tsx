import { Navigate, useLocation, useNavigate } from 'react-router'
import { requestPasswordReset, verifyPasswordResetCode } from '../../features/auth/auth.api'
import { VerifyCodeForm } from '../../features/auth/components/VerifyCodeForm'
import { getAuthReturnTo } from '../../features/auth/returnTo'
import { useLang } from '../../shared/i18n/i18n'

export function VerifyResetCodePage() {
  const { tr } = useLang()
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
      <h1 className="auth-title">{tr('رمز التحقق', 'Verification code')}</h1>
      <VerifyCodeForm
        label={tr('أدخل رمز التحقق :', 'Enter the verification code:')}
        onVerify={async code => {
          const resetToken = await verifyPasswordResetCode({ email, code })
          navigate('/reset-password', { replace: true, state: { resetToken, returnTo } })
        }}
        onResend={() => requestPasswordReset(email)}
      />
    </>
  )
}
