import { useLocation } from 'react-router'
import { useSession } from '../../app/providers/session'
import { LoginForm } from '../../features/auth/components/LoginForm'
import { getAuthIntent, getAuthReturnTo, getProviderReturnTo } from '../../features/auth/returnTo'
import { isSessionBusy } from '../../features/auth/session'
import { useLang } from '../../shared/i18n/i18n'

export function LoginPage() {
  const { tr } = useLang()
  const session = useSession()
  const { state, pathname, search } = useLocation()
  const returnTo = getAuthReturnTo(state?.returnTo)
  const intent = getAuthIntent(pathname, search)
  const provider = intent === 'provider' || (intent === undefined && !!getProviderReturnTo(returnTo))
  const notice = state?.emailVerified === true
    ? tr('تم تأكيد بريدك الإلكتروني. سجّل الدخول للمتابعة.', 'Your email is confirmed. Sign in to continue.')
    : state?.registered === true
    ? tr('تم إنشاء حسابك. سجّل الدخول للمتابعة.', 'Your account was created. Sign in to continue.')
    : state?.passwordReset === true
      ? tr('تم تعيين كلمة السر الجديدة. سجّل الدخول للمتابعة.', 'Your new password is set. Sign in to continue.')
      : null

  return (
    <>
      <h1 className="auth-title">{tr('أهلاً بعودتك !', 'Welcome back!')}</h1>
      <p className="auth-subtitle">{provider
        ? tr('أدر خدماتك، وتابع طلباتك وعروضك بكل سهولة.', 'Manage your services and keep track of your jobs and offers with ease.')
        : tr('تابع طلباتك واستمتع بتجربة خدمات أسهل.', 'Track your requests and enjoy an easier service experience.')}</p>
      {notice && <p className="alert alert--success" role="status">{notice}</p>}
      {session.status === 'loading' && <p className="auth-label" role="status">{tr('جارٍ التحقق من جلستك…', 'Checking your session…')}</p>}
      <LoginForm
        initialEmail={typeof state?.email === 'string' ? state.email : undefined}
        returnTo={returnTo}
        disabled={isSessionBusy(session)}
        provider={provider}
      />
    </>
  )
}
