import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../app/providers/session'
import heroImage from '../assets/auth/auth-hero.png'
import logoImage from '../assets/auth/logo.png'
import { getAuthIntent, getRoleHome, getRoleReturnTo } from '../features/auth/returnTo'
import { signOut } from '../features/auth/session'
import './AuthLayout.css'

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

  return (
    <div className="auth-shell" dir="rtl" lang="ar">
      <main className="auth-panel">
        <div className="auth-card">
          <Link className="auth-back" to="/">
            {/* Points right, which is "back" on an RTL page. */}
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
            عودة للصفحة الرئيسية
          </Link>
          <Link className="auth-logo" to="/" aria-label="أبشر - الصفحة الرئيسية">
            <img src={logoImage} alt="" width={141} height={67} />
          </Link>
          {session.status === 'guest' && session.logout === 'pending' && (
            <p className="auth-notice" role="status">جارٍ تسجيل الخروج…</p>
          )}
          {session.status === 'guest' && session.logout === 'failed' && (
            <p className="auth-alert" role="alert">تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.</p>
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
        <img src={heroImage} alt="" />
      </div>
    </div>
  )
}
