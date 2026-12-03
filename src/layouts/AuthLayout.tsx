import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../app/providers/session'
import heroImage from '../assets/auth/auth-hero.webp'
import logoImage from '../assets/auth/logo.webp'
import { getAuthIntent, getRoleHome, getRoleReturnTo } from '../features/auth/returnTo'
import { signOut } from '../features/auth/session'
import { SkeletonImage } from '../shared/ui/Skeleton'
import './AuthLayout.css'

/** Password-reset steps go back one step, as in the designs; other pages go home. */
function backLink(pathname: string, state: unknown): { to: string; label: string; state?: object } {
  const { email, returnTo } = (state ?? {}) as { email?: unknown; returnTo?: unknown }
  const keep = { returnTo, ...(typeof email === 'string' ? { email } : {}) }
  if (pathname === '/verify-email') return { to: '/register/client', label: 'عودة', state: { returnTo } }
  if (pathname === '/forgot-password') return { to: '/login', label: 'عودة', state: keep }
  if (pathname === '/forgot-password/verify' || pathname === '/reset-password') {
    return { to: '/forgot-password', label: 'عودة', state: keep }
  }
  return { to: '/', label: 'عودة للصفحة الرئيسية' }
}

/** Split-screen RTL shell for login, registration, and password reset. */
export function AuthLayout() {
  const session = useSession()
  const { state, pathname, search } = useLocation()
  const intent = getAuthIntent(pathname, search)
  const mismatch = session.status === 'authenticated' && intent && session.user.role !== intent

  if (session.status === 'authenticated' && !mismatch) {
    const { role } = session.user
    const destination = getRoleReturnTo(state?.returnTo, role) ?? getRoleHome(role)
    return <Navigate to={destination} replace />
  }

  const back = backLink(pathname, state)

  return (
    <div className="auth-shell" dir="rtl" lang="ar">
      <main className="auth-panel">
        <div className="auth-card">
          <Link className="auth-back" to={back.to} state={back.state}>
            {/* Points right, which is "back" on an RTL page. */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
            {back.label}
          </Link>
          <Link className="auth-logo" to="/" aria-label="أبشر - الصفحة الرئيسية">
            <img src={logoImage} alt="" width={141} height={67} />
          </Link>
          {session.status === 'guest' && session.logout === 'pending' && (
            <p className="alert alert--loading" role="status">جارٍ تسجيل الخروج…</p>
          )}
          {session.status === 'guest' && session.logout === 'failed' && (
            <p className="alert alert--warning" role="alert">تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.</p>
          )}
          {mismatch && session.status === 'authenticated' ? (
            <section aria-labelledby="account-choice-title">
              <h1 id="account-choice-title" className="auth-title">أنت مسجّل الدخول بحساب آخر</h1>
              <p className="auth-label" role="status">
                حسابك الحالي {session.user.role === 'client' ? 'حساب عميل' : session.user.role === 'provider' ? 'حساب مزود خدمة' : 'حساب مسؤول'}.
                {' '}للمتابعة {intent === 'provider' ? 'كمزود خدمة' : 'كعميل'}، سجّل الخروج أولاً ثم استخدم الحساب المناسب أو أنشئ حساباً جديداً.
              </p>
              <p><Link to={getRoleHome(session.user.role)}>البقاء في حسابي الحالي</Link></p>
              <button className="auth-submit" type="button" onClick={() => { void signOut() }}>
                {pathname.startsWith('/register/') ? 'تسجيل الخروج ومتابعة التسجيل' : 'تسجيل الخروج واستخدام حساب آخر'}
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
