import { useEffect, useMemo, type CSSProperties, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
// The client pages' own photos; the guest landing page uses different ones.
import heroImage from '../../assets/client/requests-hero.webp'
import trustImage from '../../assets/landing/service-delivery-wide.webp'
import { useCategories } from '../../features/categories/categories.queries'
import { ClientHeader } from '../../features/client/home/ClientHeader'
import { RequestCard } from '../../features/client/home/RequestCard'
import { useMyPosts } from '../../features/client/posts/posts.queries'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { HeroStats } from '../../features/landing/components/HeroStats'
import { ArrowIcon, ShieldIcon, StarIcon, UsersIcon } from '../../features/landing/components/LandingIcons'
import { useLang, type Text } from '../../shared/i18n/i18n'
import { Skeleton, SkeletonImage, SkeletonStatus } from '../../shared/ui/Skeleton'
import '../public/LandingPage.css'
import './ClientHomePage.css'
import './ClientLandingPage.css'

const steps: { title: Text; text: Text }[] = [
  {
    title: { ar: 'انشر طلبك', en: 'Post your request' },
    text: { ar: 'اختر الخدمة، صف مهمتك، وحدّد السعر الأقصى والموعد المناسب لك.', en: 'Pick a service, describe your task, and set your maximum price and preferred time.' },
  },
  {
    title: { ar: 'قارن العروض', en: 'Compare offers' },
    text: { ar: 'يرسل المزودون القريبون منك أسعارهم، وتطّلع على ملف كل منهم وتقييمه.', en: 'Nearby providers send their prices, and you can check each one’s profile and rating.' },
  },
  {
    title: { ar: 'اختر الأنسب', en: 'Choose the best fit' },
    text: { ar: 'اعتمد العرض الذي يناسبك، ويُحجز المبلغ بأمان حتى تتم المهمة.', en: 'Accept the offer that suits you, and the amount is held securely until the task is done.' },
  },
  {
    title: { ar: 'أكّد وقيّم', en: 'Confirm and rate' },
    text: { ar: 'عند انتهاء المهمة أكّد استلامها وقيّم المزوّد ليستفيد غيرك.', en: 'When the task is finished, confirm it and rate the provider to help others.' },
  },
]

const trustPoints: { id: string; icon: ReactNode; title: Text; text: Text }[] = [
  {
    id: 'safe', icon: <ShieldIcon />,
    title: { ar: 'مبلغك محفوظ', en: 'Your money is protected' },
    text: { ar: 'لا يُحوَّل المبلغ للمزوّد إلا بعد أن تؤكد إتمام المهمة.', en: 'The provider is paid only after you confirm the task is complete.' },
  },
  {
    id: 'trusted', icon: <UsersIcon />,
    title: { ar: 'مزودون موثوقون', en: 'Trusted providers' },
    text: { ar: 'يتحقق أبشر من هوية كل مزوّد قبل أن يقدّم أي عرض.', en: 'Absher verifies every provider’s identity before they can make an offer.' },
  },
  {
    id: 'reviews', icon: <StarIcon filled />,
    title: { ar: 'تقييمات حقيقية', en: 'Genuine reviews' },
    text: { ar: 'كل تقييم يأتي من عميل أنجز مهمة فعلًا عبر أبشر.', en: 'Every review comes from a client who actually completed a task on Absher.' },
  },
]

/** Glides to the section named in the address (the shared footer links to #clients). */
function useSectionScroll() {
  const { hash, key } = useLocation()
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (typeof target?.scrollIntoView !== 'function') return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }, [hash, key])
}

function RecentRequests() {
  const { lang, tr } = useLang()
  const { data, isError, isFetching, refetch } = useMyPosts()
  const posts = useMemo(
    () => [...new Map(data?.pages.flatMap(page => page.items.map(post => [post.id, post] as const))).values()],
    [data],
  )
  const recent = posts.slice(0, 3)
  const now = usePostExpiry(recent, refetch)
  const categories = useCategories()
  const names = useMemo(
    () => new Map(categories.data?.map(category => [category.id, lang === 'en' ? category.nameEn : category.nameAr || category.nameEn])),
    [categories.data, lang],
  )

  if (isError) {
    return (
      <div className="client-requests-state" role="alert">
        <p>{tr('تعذّر تحميل طلباتك.', "Couldn't load your requests.")}</p>
        <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
      </div>
    )
  }
  if (!data) {
    return (
      <>
        <SkeletonStatus label={tr('جارٍ تحميل طلباتك…', 'Loading your requests…')} />
        <ul className="client-request-grid client-landing-requests" aria-hidden="true">
          {Array.from({ length: 3 }, (_, index) => (
            <li key={index} className="client-request">
              <Skeleton style={{ width: '45%', height: 22 }} />
              <Skeleton style={{ width: '90%', height: 14, marginTop: 18 }} />
              <Skeleton style={{ width: '100%', height: 44, marginTop: 28 }} />
            </li>
          ))}
        </ul>
      </>
    )
  }
  if (recent.length === 0) {
    return (
      <div className="client-requests-state">
        <p>{tr('لم تنشر أي طلب بعد. ابدأ بطلبك الأول وستصلك عروض المزودين خلال دقائق.', "You haven't posted a request yet. Start your first one and provider offers will arrive within minutes.")}</p>
        <Link className="landing-button landing-button-navy" to="/client/posts/new">{tr('أنشئ طلبك الأول', 'Create your first request')} <ArrowIcon /></Link>
      </div>
    )
  }
  return (
    <ul className="client-request-grid client-landing-requests">
      {recent.map(post => <RequestCard key={post.id} post={post} now={now} title={names.get(post.category.id) ?? post.category.nameEn} />)}
    </ul>
  )
}

/** The signed-in client's home ("الرئيسية"): the landing page's look, with client actions. */
export function ClientLandingPage() {
  const { tr, t } = useLang()
  useSectionScroll()

  return (
    <div className="landing client-home client-landing" id="top">
      <ClientHeader />

      <main>
        <section className="client-hero" style={{ '--client-hero-image': `url(${heroImage})` } as CSSProperties} aria-labelledby="client-landing-title">
          <div className="landing-container client-hero-inner">
            <h1 id="client-landing-title">{tr('أهلاً بك في أبشر', 'Welcome to Absher')}</h1>
            <p>{tr('ماذا ننجز لك اليوم؟ اطلب مهمتك وقارن عروض المزودين.', 'What can we get done for you today? Request a task and compare provider offers.')}</p>
            <div className="client-landing-hero-actions">
              <Link className="landing-button landing-button-green landing-button-lg client-hero-cta" to="/client/posts/new">
                {tr('اطلب خدمة جديدة', 'Request a new service')}
                <ArrowIcon />
              </Link>
              <Link className="landing-button landing-button-lg client-landing-ghost" to="/client">
                {tr('متابعة طلباتي', 'Track my requests')}
              </Link>
            </div>
            <HeroStats />
          </div>
        </section>

        <section id="requests" className="landing-section landing-container" aria-labelledby="requests-title">
          <div className="client-landing-head">
            <div>
              <h2 id="requests-title" className="landing-title">{tr('آخر طلباتك', 'Your latest requests')}</h2>
              <p className="landing-subtitle">{tr('تابع حالة طلباتك وعروض المزودين عليها', 'Follow your requests and the offers providers send')}</p>
            </div>
            <Link className="client-landing-more" to="/client">{tr('عرض كل الطلبات', 'View all requests')} <ArrowIcon /></Link>
          </div>
          <RecentRequests />
        </section>

        <section id="how" className="landing-section landing-container" aria-labelledby="how-title">
          <h2 id="how-title" className="landing-title">{tr('كيف يعمل أبشر؟', 'How does Absher work?')}</h2>
          <p className="landing-subtitle">{tr('أربع خطوات بسيطة من نشر الطلب حتى إنجاز المهمة', 'Four simple steps from posting a request to getting it done')}</p>
          <ol className="client-landing-steps">
            {steps.map((step, index) => (
              <li key={step.title.en}>
                <span className="client-landing-step-number" aria-hidden="true">{index + 1}</span>
                <h3>{t(step.title)}</h3>
                <p>{t(step.text)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="clients" className="landing-section landing-container landing-feature" aria-labelledby="clients-title">
          <SkeletonImage className="landing-feature-image client-landing-photo" src={trustImage} alt="" width={575} height={518} />
          <div className="landing-feature-text">
            <h2 id="clients-title" className="landing-title">{tr('لماذا يختار العملاء أبشر؟', 'Why do clients choose Absher?')}</h2>
            <ul className="client-landing-trust">
              {trustPoints.map(point => (
                <li key={point.id}>
                  <span className="client-landing-trust-icon">{point.icon}</span>
                  <div><h3>{t(point.title)}</h3><p>{t(point.text)}</p></div>
                </li>
              ))}
            </ul>
            <Link className="landing-button landing-button-navy" to="/client/posts/new">{tr('اطلب خدمة الآن', 'Request a service now')}</Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  )
}
