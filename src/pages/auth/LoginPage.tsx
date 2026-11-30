import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { LoginForm } from '../../features/auth/components/LoginForm'
import { getClientReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'

export function LoginPage() {
  const session = useSession()
  const { state } = useLocation()
  const notice = state?.registered === true
    ? 'تم إنشاء حسابك. سجّل الدخول للمتابعة.'
    : state?.passwordReset === true
      ? 'تم تعيين كلمة السر الجديدة. سجّل الدخول للمتابعة.'
      : null

  return (
    <>
      <h1 className="auth-title">أهلاً بعودتك !</h1>
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      {session.status === 'loading' && <p className="auth-label" role="status">جارٍ التحقق من جلستك…</p>}
      <LoginForm
        initialEmail={typeof state?.email === 'string' ? state.email : undefined}
        returnTo={getClientReturnTo(state?.returnTo)}
        disabled={isSessionBusy(session)}
      />
    </>
  )
}
