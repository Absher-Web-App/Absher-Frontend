import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../app/providers/session'
import heroImage from '../assets/auth/auth-hero.webp'
import logoImage from '../assets/auth/logo.webp'
import { getAuthIntent, getRoleHome, getRoleReturnTo } from '../features/auth/returnTo'
import { signOut } from '../features/auth/session'
import { LanguageSwitch } from '../shared/i18n/LanguageSwitch'
import { pick, useLang } from '../shared/i18n/i18n'
import { SkeletonImage } from '../shared/ui/Skeleton'
import './AuthLayout.css'

/** Password-reset steps go back one step, as in the designs; other pages go home. */
function backLink(pathname: string, state: unknown): { to: string; label: string; state?: object } {
  const { email, returnTo } = (state ?? {}) as { email?: unknown; returnTo?: unknown }
  const keep = { returnTo, ...(typeof email === 'string' ? { email } : {}) }
  const label = pick('عودة', 'Back')
  if (pathname === '/verify-email') return { to: '/register/client', label, state: { returnTo } }
  if (pathname === '/forgot-password') return { to: '/login', label, state: keep }
  if (pathname === '/forgot-password/verify' || pathname === '/reset-password') {
    return { to: '/forgot-password', label, state: keep }
  }
  return { to: '/', label: pick('عودة للصفحة الرئيسية', 'Back to home') }
}

/** Split-screen shell for login, registration, and password reset. */
export function AuthLayout() {
  const { tr } = useLang()
  const session = useSession()
  const { state, pathname, search } = useLocation()
  const intent = getAuthIntent(pathname, search)
  const roleHome = session.status === 'authenticated' ? getRoleHome(session.user.role) : null
  const mismatch = session.status === 'authenticated' && (!roleHome || (intent && session.user.role !== intent))

  if (session.status === 'authenticated' && roleHome && !mismatch) {
    const { role } = session.user
    const destination = getRoleReturnTo(state?.returnTo, role) ?? roleHome
    return <Navigate to={destination} replace />
  }

  const back = backLink(pathname, state)

  return (
    <div className="auth-shell">
      <main className="auth-panel">
        <LanguageSwitch className="language-switch--auth" />
        <div className="auth-card">
          <Link className="auth-back" to={back.to} state={back.state}>
            {/* Points right, which is "back" on an RTL page; flipped in English. */}
            <svg className="flip-ltr" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
            {back.label}
          </Link>
          <Link className="auth-logo" to="/" aria-label={tr('أبشر - الصفحة الرئيسية', 'Absher - Home')}>
            <img src={logoImage} alt="" width={141} height={67} decoding="async" />
          </Link>
          {session.status === 'guest' && session.logout === 'pending' && (
            <p className="alert alert--loading" role="status">{tr('جارٍ تسجيل الخروج…', 'Signing out…')}</p>
          )}
          {session.status === 'guest' && session.logout === 'failed' && (
            <p className="alert alert--warning" role="alert">
              {tr('تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.', 'You were signed out on this device, but the server could not confirm it.')}
            </p>
          )}
          {mismatch && session.status === 'authenticated' ? (
            <section aria-labelledby="account-choice-title">
              <h1 id="account-choice-title" className="auth-title">{tr('أنت مسجّل الدخول بحساب آخر', 'You are signed in with another account')}</h1>
              <p className="auth-label" role="status">
                {roleHome
                  ? tr(
                    `حسابك الحالي ${session.user.role === 'client' ? 'حساب عميل' : 'حساب مزود خدمة'}. للمتابعة ${intent === 'provider' ? 'كمزود خدمة' : 'كعميل'}، سجّل الخروج أولاً ثم استخدم الحساب المناسب أو أنشئ حساباً جديداً.`,
                    `You are signed in with a ${session.user.role === 'client' ? 'client' : 'service provider'} account. To continue as a ${intent === 'provider' ? 'service provider' : 'client'}, sign out first, then use the right account or create a new one.`,
                  )
                  : tr('حسابك الحالي مخصص للوحة تحكم الإدارة. سجّل الخروج للمتابعة بحساب عميل أو مزود خدمة.',
                    'Your account is for the admin dashboard. Sign out to continue with a client or service provider account.')}
              </p>
              {roleHome && <p><Link to={roleHome}>{tr('البقاء في حسابي الحالي', 'Stay in my current account')}</Link></p>}
              <button className="auth-submit" type="button" onClick={() => { void signOut() }}>
                {pathname.startsWith('/register/')
                  ? tr('تسجيل الخروج ومتابعة التسجيل', 'Sign out and continue signing up')
                  : tr('تسجيل الخروج واستخدام حساب آخر', 'Sign out and use another account')}
              </button>
            </section>
          ) : <Outlet />}
        </div>
      </main>
      <div className="auth-hero" aria-hidden="true">
        <SkeletonImage src={heroImage} alt="" loading="eager" fetchPriority="high" />
      </div>
    </div>
  )
}
