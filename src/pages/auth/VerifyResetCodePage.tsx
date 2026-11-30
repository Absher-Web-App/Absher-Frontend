import { Navigate, useLocation } from 'react-router'
import { VerifyCodeForm } from '../../features/auth/components/VerifyCodeForm'
import { getClientReturnTo } from '../../features/auth/returnTo'

export function VerifyResetCodePage() {
  const { state } = useLocation()
  const returnTo = getClientReturnTo(state?.returnTo)

  // The email lives only in navigation state, so a reload or direct visit restarts the flow.
  if (typeof state?.email !== 'string' || !state.email) {
    return <Navigate to="/forgot-password" replace state={{ returnTo }} />
  }

  return (
    <>
      <h1 className="auth-title">رمز التحقق</h1>
      <VerifyCodeForm email={state.email} returnTo={returnTo} />
    </>
  )
}
