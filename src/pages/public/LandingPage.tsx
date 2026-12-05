import { useEffect } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { getRoleHome } from '../../features/auth/returnTo'
import { signOut } from '../../features/auth/session'
import { useSession } from '../../app/providers/session'
import clientImage from '../../assets/landing/client-at-home.webp'
import heroImage from '../../assets/landing/hero.webp'
import providerImage from '../../assets/landing/provider-delivery.webp'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { LandingHeader } from '../../features/landing/components/LandingHeader'
import { ArrowIcon, ShieldIcon, StarIcon, UsersIcon } from '../../features/landing/components/LandingIcons'
import { ReviewsMarquee } from '../../features/landing/components/ReviewsMarquee'
import { heroStats, landingLinks, reviewRows, services } from '../../features/landing/landingContent'
import { PageSkeleton, SkeletonCard, SkeletonImage, SkeletonStatus } from '../../shared/ui/Skeleton'
import './LandingPage.css'
import { useCategories } from '../../features/categories/categories.queries'
import { categoryDisplayName } from '../../features/categories/useCategoryName'
import { useLang } from '../../shared/i18n/i18n'

const statIcons = { star: <StarIcon />, shield: <ShieldIcon />, users: <UsersIcon /> }

/** Glides to the section named in the address, e.g. "/#services", each time a section link is used. */
function useSectionScroll() {
  const { hash, key } = useLocation()
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (typeof target?.scrollIntoView !== 'function') return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    // Sections keep their scroll-margin-top, so they stop below the pinned header.
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }, [hash, key])
}

/** Where a signed-in user's "home" is; the landing page itself is for guests. */
function signedInHome(role: string) {
  if (role === 'client') return '/client/home'
  if (role === 'provider') return getRoleHome('provider')
  return null
}

export function LandingPage() {
  const session = useSession()
  const { hash } = useLocation()
  const home = session.status === 'authenticated' ? signedInHome(session.user.role) : null

  // Signed-in clients and providers have their own home; keep the section they asked for.
  if (home) return <Navigate to={home + hash} replace />
  if (session.status === 'loading') return <PageSkeleton />
  return <GuestLanding />
}

function GuestLanding() {
  useSectionScroll()
  const { lang, t, tr } = useLang()
  const session = useSession()
  const categories = useCategories()
  const isAdmin = session.status === 'authenticated' && session.user.role === 'admin'

  return (
    <div className="landing" id="top">
      <LandingHeader />

      <main>
        <section aria-labelledby="landing-hero-title">
          <div className="landing-hero" style={{ backgroundImage: `url(${heroImage})` }}>
            <h1 id="landing-hero-title">
              {tr('مهامك اليومية تُنجز بضغطة زر..', 'Your daily tasks, done in one tap.')}<br />{tr('وأبشر بالباقي', 'Absher takes care of the rest')}
            </h1>
            <p>{tr('منصة تجمعك بمزودي خدمات موثوقين لإنجاز مشاويرك وطلباتك اليومية بسرعة وأمان', 'A platform that connects you with trusted providers to get your errands and daily requests done quickly and safely')}</p>
            {isAdmin && (
              <p>{tr('حسابك الحالي مخصص للوحة تحكم الإدارة. سجّل الخروج لاستخدام حساب عميل أو مزود خدمة.', 'Your account is for the admin dashboard. Sign out to use a client or service provider account.')}</p>
            )}
            {session.status === 'guest' && session.logout === 'failed' && (
              <p className="alert alert--warning" role="alert">{tr('تم تسجيل خروجك من هذا الجهاز، لكن تعذّر تأكيد ذلك مع الخادم.', 'You were signed out on this device, but the server could not confirm it.')}</p>
            )}
            <div className="landing-hero-actions">
              {isAdmin ? (
                <button className="landing-button landing-button-navy landing-button-lg" type="button" onClick={() => { void signOut() }}>
                  {tr('تسجيل الخروج', 'Sign out')}
                </button>
              ) : session.status === 'guest' && session.logout === 'pending' ? (
                <p role="status">{tr('جارٍ تسجيل الخروج…', 'Signing out…')}</p>
              ) : (
                <>
                  <Link className="landing-button landing-button-navy landing-button-lg" to={landingLinks.login + '?role=client'}>
                    {tr('تسجيل الدخول كعميل', 'Sign in as a client')}
                    <ArrowIcon />
                  </Link>
                  <Link className="landing-button landing-button-light landing-button-lg" to={landingLinks.login + '?role=provider'}>
                    {tr('تسجيل الدخول كمزود', 'Sign in as a provider')}
                  </Link>
                </>
              )}
            </div>
            <ul className="landing-stats">
              {heroStats.map(stat => (
                <li key={stat.icon}>{statIcons[stat.icon]}{t(stat.label)}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="services" className="landing-section landing-container" aria-labelledby="services-title">
          <h2 id="services-title" className="landing-title">{tr('خدماتنا اليومية', 'Our daily services')}</h2>
          <p className="landing-subtitle">{tr('اختر المهمة التي تشغلك، ودع مزودي الخدمات الموثوقين ينجزونها عنك', 'Pick the task on your mind and let trusted providers handle it for you')}</p>
          {categories.isPending && <SkeletonStatus label={tr('جارٍ تحميل الخدمات…', 'Loading services…')} />}
          {categories.isError && <p className="alert alert--error" role="alert">{tr('تعذّر تحميل الخدمات.', 'Could not load services.')} <button disabled={categories.isFetching} onClick={() => { void categories.refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button></p>}
          {categories.isSuccess && categories.data.length === 0 && <p>{tr('لا توجد خدمات متاحة حالياً.', 'No services are available right now.')}</p>}
          <ul className="landing-services">
            {categories.isPending && Array.from({ length: 4 }, (_, index) => <li key={index}><SkeletonCard /></li>)}
            {!categories.isError && services
              .filter(service => categories.data?.some(category => service.slugs.includes(category.slug)))
              .map(service => (
                <li key={service.id} className="landing-service">
                  <SkeletonImage src={service.image} alt="" width={285} height={190} />
                  <div>
                    <h3>{t(service.title)}</h3>
                    <p>{t(service.description)}</p>
                    <Link className="landing-service-button" to={`/services/${service.id}`} aria-label={tr(`عرض تفاصيل ${t(service.title)}`, `View ${t(service.title)} details`)}>
                      {tr('عرض التفاصيل', 'View details')}
                      <ArrowIcon />
                    </Link>
                  </div>
                </li>
              ))}
            {/* Categories added later without a designed card still appear, by name. */}
            {!categories.isError && categories.data
              ?.filter(category => !services.some(service => service.slugs.includes(category.slug)))
              .map(category => (
                <li key={category.id} className="landing-service">
                  <div><h3>{categoryDisplayName(category, lang)}</h3></div>
                </li>
              ))}
          </ul>
        </section>

        <section id="clients" className="landing-section landing-container landing-feature" aria-labelledby="clients-title">
          <SkeletonImage className="landing-feature-image" src={clientImage} alt="" width={575} height={518} />
          <div className="landing-feature-text">
            <h2 id="clients-title" className="landing-title">{tr('أنجز مشاويرك ومهامك دون أن تغادر مكانك', 'Get your errands done without leaving your seat')}</h2>
            <p>
              {tr(
                'حدد الخدمة التي تحتاجها، صف تفاصيل مهمتك، وضع السعر الأقصى الذي يناسبك. قارن بين عروض مزودي الخدمات الموثوقين واختر الأنسب لك، مع بقاء مبلغك محفوظاً بأمان حتى تؤكد استلام المهمة.',
                'Choose the service you need, describe your task and set the most you want to pay. Compare offers from trusted providers and pick the best fit, while your money stays safely held until you confirm the task is done.',
              )}
            </p>
            <Link className="landing-button landing-button-navy" to={landingLinks.requestService}>{tr('اطلب خدمة الآن', 'Request a service now')}</Link>
          </div>
        </section>

        <section id="providers" className="landing-section landing-container landing-feature landing-feature-reverse" aria-labelledby="providers-title">
          <SkeletonImage className="landing-feature-image landing-feature-image-square" src={providerImage} alt="" width={575} height={383} />
          <div className="landing-feature-text">
            <h2 id="providers-title" className="landing-title">{tr('استثمر وقتك وحقّق دخلاً إضافياً بكل مرونة', 'Make the most of your time and earn extra income, on your terms')}</h2>
            <p>
              {tr(
                'تصفح الطلبات المتاحة في مدينتك، وقدّم عرض سعرك الثابت على المهام التي تناسب وقتك ومهاراتك. أنجز المهام بثقة، وتابع أرباحك المضمونة مباشرة في حسابك بعد كل مهمة مكتملة.',
                'Browse open requests in your city and send a fixed-price offer on the tasks that suit your time and skills. Complete tasks with confidence and track your guaranteed earnings in your account after every finished job.',
              )}
            </p>
            <Link className="landing-button landing-button-navy" to={landingLinks.joinAsProvider}>{tr('انضم كمزود خدمة', 'Become a provider')}</Link>
          </div>
        </section>

        <section id="reviews" className="landing-section" aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="landing-title landing-container">{tr('آراء عملائنا وتجاربهم', 'What our clients say')}</h2>
          <div className="landing-reviews">
            {reviewRows.map((row, index) => <ReviewsMarquee key={index} reviews={row} reverse={index % 2 === 1} />)}
          </div>
          <div className="landing-container landing-reviews-cta">
            <Link className="landing-button landing-button-navy" to={landingLinks.registerClient}>{tr('جرّب أبشر الآن', 'Try Absher now')}</Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  )
}
