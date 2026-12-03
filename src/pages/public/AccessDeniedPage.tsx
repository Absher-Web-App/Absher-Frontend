import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { getRoleHome } from '../../features/auth/returnTo'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import './NotFoundPage.css'

/** A closed padlock on the brand navy, with a lime keyhole. */
const LockIllustration = () => (
  <svg className="not-found-art" viewBox="0 0 240 160" fill="none" aria-hidden="true">
    <path d="M24 130h192" stroke="#abd0dd" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
    <path d="M96 66V50a24 24 0 0 1 48 0v16" stroke="#051628" strokeWidth="10" strokeLinecap="round" />
    <rect x="78" y="62" width="84" height="64" rx="14" fill="#051628" />
    <circle cx="120" cy="88" r="8" fill="#a6e66b" />
    <path d="M120 94v14" stroke="#a6e66b" strokeWidth="6" strokeLinecap="round" />
  </svg>
)

export function AccessDeniedPage() {
  const session = useSession()
  const home = session.status === 'authenticated' ? getRoleHome(session.user.role) : null

  return (
    <section className="not-found" aria-labelledby="access-denied-title">
      <LockIllustration />
      <h1 id="access-denied-title" className="landing-title">لا تملك صلاحية الوصول</h1>
      <p className="landing-subtitle">حسابك لا يملك صلاحية الدخول إلى هذا القسم.</p>
      <div className="not-found-actions">
        {home && (
          <Link className="landing-button landing-button-navy" to={home}>
            الذهاب إلى حسابي
            <ArrowIcon />
          </Link>
        )}
        <Link className={`landing-button ${home ? 'landing-button-light' : 'landing-button-navy'}`} to="/">
          العودة للرئيسية
          {!home && <ArrowIcon />}
        </Link>
      </div>
    </section>
  )
}
