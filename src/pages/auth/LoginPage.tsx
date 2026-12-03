import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { LoginForm } from '../../features/auth/components/LoginForm'
import { getAuthIntent, getAuthReturnTo, getProviderReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'

export function LoginPage() {
  const session = useSession()
  const { state, pathname, search } = useLocation()
  const returnTo = getAuthReturnTo(state?.returnTo)
  const intent = getAuthIntent(pathname, search)
  const provider = intent === 'provider' || (intent === undefined && !!getProviderReturnTo(returnTo))
  const notice = state?.emailVerified === true
    ? 'تم تأكيد بريدك الإلكتروني. سجّل الدخول للمتابعة.'
    : state?.registered === true
    ? 'تم إنشاء حسابك. سجّل الدخول للمتابعة.'
    : state?.passwordReset === true
      ? 'تم تعيين كلمة السر الجديدة. سجّل الدخول للمتابعة.'
      : null

  return (
    <>
      <h1 className="auth-title">أهلاً بعودتك !</h1>
      <p className="auth-subtitle">{provider ? 'أدر خدماتك، وتابع طلباتك وعروضك بكل سهولة.' : 'تابع طلباتك واستمتع بتجربة خدمات أسهل.'}</p>
      {notice && <p className="alert alert--success" role="status">{notice}</p>}
      {session.status === 'loading' && <p className="auth-label" role="status">جارٍ التحقق من جلستك…</p>}
      <LoginForm
        initialEmail={typeof state?.email === 'string' ? state.email : undefined}
        returnTo={returnTo}
        disabled={isSessionBusy(session)}
        provider={provider}
      />
    </>
  )
}
