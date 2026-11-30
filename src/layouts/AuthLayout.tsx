import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../app/providers/session'
import heroImage from '../assets/auth/auth-hero.png'
import logoImage from '../assets/auth/logo.png'
import { getClientReturnTo } from '../features/auth/returnTo'
import './AuthLayout.css'

/** Split-screen RTL shell for login, registration, and password reset. */
export function AuthLayout() {
  const session = useSession()
  const { state } = useLocation()

  if (session.status === 'authenticated') {
    const returnTo = getClientReturnTo(state?.returnTo)
    return <Navigate to={session.user.role === 'client' ? returnTo ?? '/client' : '/access-denied'} replace />
  }

  return (
    <div className="auth-shell" dir="rtl" lang="ar">
      <main className="auth-panel">
        <div className="auth-card">
          <Link className="auth-logo" to="/" aria-label="أبشر - الصفحة الرئيسية">
            <img src={logoImage} alt="" width={141} height={67} />
          </Link>
          {session.status === 'guest' && session.logout === 'pending' && (
            <p className="auth-notice" role="status">جارٍ تسجيل الخروج…</p>
          )}
          {session.status === 'guest' && session.logout === 'failed' && (
            <p className="auth-alert" role="alert">تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.</p>
          )}
          <Outlet />
        </div>
      </main>
      <div className="auth-hero" aria-hidden="true">
        <img src={heroImage} alt="" />
      </div>
    </div>
  )
}
