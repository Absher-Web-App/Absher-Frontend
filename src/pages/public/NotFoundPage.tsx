import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { getRoleHome } from '../../features/auth/returnTo'
import { signOut } from '../../features/auth/session'
import { ClientHeader } from '../../features/client/home/ClientHeader'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { LandingHeader } from '../../features/landing/components/LandingHeader'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { ProviderHeader } from '../../features/provider/components/ProviderHeader'
import { useLang } from '../../shared/i18n/i18n'
import './LandingPage.css'
import './NotFoundPage.css'

/** A map pin that lost its way: the route line ends in a question mark. */
const LostIllustration = () => (
  <svg className="not-found-art" viewBox="0 0 240 160" fill="none" aria-hidden="true">
    <path d="M20 132c40-34 70 6 108-18s38-62 74-62" stroke="#abd0dd" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
    <circle cx="20" cy="132" r="9" fill="#a6e66b" />
    <path d="M202 18a26 26 0 0 0-26 26c0 19 26 46 26 46s26-27 26-46a26 26 0 0 0-26-26Z" fill="#051628" />
    <path d="M195 38a7 7 0 1 1 9.5 6.5c-2 .8-2.5 2-2.5 4v2" stroke="#a6e66b" strokeWidth="4" strokeLinecap="round" />
    <circle cx="202" cy="58" r="2.6" fill="#a6e66b" />
  </svg>
)

export function NotFoundPage() {
  const { tr } = useLang()
  const session = useSession()
  const role = session.status === 'authenticated' ? session.user.role : null
  const home = role ? getRoleHome(role) : null

  return (
    <div className="landing not-found-page" id="top">
      {role === 'client' ? <ClientHeader /> : role === 'provider' ? <ProviderHeader /> : <LandingHeader sectionBase="/" />}

      <main className="landing-container not-found" aria-labelledby="not-found-title">
        <LostIllustration />
        <p className="not-found-code" aria-hidden="true" dir="ltr">4<span>0</span>4</p>
        <h1 id="not-found-title" className="landing-title">{tr('الصفحة غير موجودة', 'Page not found')}</h1>
        <p className="landing-subtitle">
          {tr(
            'يبدو أن هذا المشوار انتهى في مكان غير صحيح. ربما تغيّر الرابط أو لم تعد الصفحة متاحة.',
            'Looks like this trip ended up in the wrong place. The link may have changed, or the page is no longer available.',
          )}
        </p>
        <div className="not-found-actions">
          {home && (
            <Link className="landing-button landing-button-navy" to={home}>
              {tr('الذهاب إلى حسابي', 'Go to my account')}
              <ArrowIcon />
            </Link>
          )}
          {role === 'admin' && (
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void signOut() }}>
              {tr('تسجيل الخروج', 'Sign out')}
            </button>
          )}
          <Link className={`landing-button ${role ? 'landing-button-light' : 'landing-button-navy'}`} to="/">
            {tr('العودة للرئيسية', 'Back to home')}
            {!role && <ArrowIcon />}
          </Link>
        </div>
        {session.status === 'guest' && session.logout === 'pending' && (
          <p className="alert alert--loading" role="status">{tr('جارٍ تسجيل الخروج…', 'Signing out…')}</p>
        )}
        {session.status === 'guest' && session.logout === 'failed' && (
          <p className="alert alert--warning" role="alert">{tr('تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.', 'You were signed out on this device, but the server could not confirm it.')}</p>
        )}
      </main>

      <LandingFooter />
    </div>
  )
}
