import { Navigate, useLocation, useNavigate } from 'react-router'
import { resendEmailVerification, verifyEmail } from '../../features/auth/auth.api'
import { VerifyCodeForm } from '../../features/auth/components/VerifyCodeForm'
import { getClientReturnTo } from '../../features/auth/returnTo'
import { useLang } from '../../shared/i18n/i18n'

/** Sign-up step two: the code emailed to a new client. Verified clients then log in. */
export function VerifyEmailPage() {
  const { tr } = useLang()
  const { state } = useLocation()
  const navigate = useNavigate()
  const returnTo = getClientReturnTo(state?.returnTo)

  // The email lives only in navigation state, so a reload or direct visit restarts sign-up.
  if (typeof state?.email !== 'string' || !state.email) {
    return <Navigate to="/register/client" replace state={{ returnTo }} />
  }
  const email: string = state.email

  return (
    <>
      <h1 className="auth-title">{tr('رمز التحقق', 'Verification code')}</h1>
      <VerifyCodeForm
        label={tr('أدخل رمز التحقق المرسل إلى بريدك الالكتروني :', 'Enter the verification code sent to your email:')}
        onVerify={async code => {
          await verifyEmail({ email, code })
          navigate('/login?role=client', { replace: true, state: { emailVerified: true, email, returnTo } })
        }}
        onResend={() => resendEmailVerification(email)}
      />
    </>
  )
}
