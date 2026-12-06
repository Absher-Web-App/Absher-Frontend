import { useState } from 'react'
import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { RegisterForm } from '../../features/auth/components/RegisterForm'
import { getClientReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'
import { useLang } from '../../shared/i18n/i18n'

export function ClientRegisterPage() {
  const { tr } = useLang()
  const session = useSession()
  const { state } = useLocation()
  const [verifying, setVerifying] = useState(false)

  return (
    <>
      {verifying ? (
        <h1 className="auth-title">{tr('رمز التحقق', 'Verification code')}</h1>
      ) : (
        <>
          <h1 className="auth-title">{tr('أهلاً بك في أبشر !', 'Welcome to Absher!')}</h1>
          <p className="auth-subtitle">{tr('اكتشف الخدمات، وأنجز احتياجاتك اليومية بسهولة وراحة.', 'Discover services and get your everyday needs done with ease.')}</p>
        </>
      )}
      <RegisterForm role="client" returnTo={getClientReturnTo(state?.returnTo)} disabled={isSessionBusy(session)} onVerifyingChange={setVerifying} />
    </>
  )
}
