import { useState } from 'react'
import { useLocation } from 'react-router'
import { getProviderReturnTo } from '../../features/auth/returnTo'
import { useSession } from '../../app/providers/session'
import { RegisterForm } from '../../features/auth/components/RegisterForm'
import { isSessionBusy } from '../../features/auth/session'
import { useLang } from '../../shared/i18n/i18n'

export function ProviderRegisterPage() {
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
          <p className="auth-subtitle">{tr('انضم إلينا، ووسّع فرصك للوصول إلى عملاء جدد.', 'Join us and grow your reach to new clients.')}</p>
        </>
      )}
      <RegisterForm role="provider" returnTo={getProviderReturnTo(state?.returnTo)} disabled={isSessionBusy(session)} onVerifyingChange={setVerifying} />
    </>
  )
}
