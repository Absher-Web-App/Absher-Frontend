import { useEffect, useMemo, type CSSProperties } from 'react'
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
import { Skeleton, SkeletonImage, SkeletonStatus } from '../../shared/ui/Skeleton'
import '../public/LandingPage.css'
import './ClientHomePage.css'
import './ClientLandingPage.css'

const steps = [
  { title: 'انشر طلبك', text: 'اختر الخدمة، صف مهمتك، وحدّد السعر الأقصى والموعد المناسب لك.' },
  { title: 'قارن العروض', text: 'يرسل المزودون القريبون منك أسعارهم، وتطّلع على ملف كل منهم وتقييمه.' },
  { title: 'اختر الأنسب', text: 'اعتمد العرض الذي يناسبك، ويُحجز المبلغ بأمان حتى تتم المهمة.' },
  { title: 'أكّد وقيّم', text: 'عند انتهاء المهمة أكّد استلامها وقيّم المزوّد ليستفيد غيرك.' },
]

const trustPoints = [
  { icon: <ShieldIcon />, title: 'مبلغك محفوظ', text: 'لا يُحوَّل المبلغ للمزوّد إلا بعد أن تؤكد إتمام المهمة.' },
  { icon: <UsersIcon />, title: 'مزودون موثوقون', text: 'يتحقق أبشر من هوية كل مزوّد قبل أن يقدّم أي عرض.' },
  { icon: <StarIcon filled />, title: 'تقييمات حقيقية', text: 'كل تقييم يأتي من عميل أنجز مهمة فعلًا عبر أبشر.' },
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
  const { data, isError, isFetching, refetch } = useMyPosts()
  const posts = useMemo(
    () => [...new Map(data?.pages.flatMap(page => page.items.map(post => [post.id, post] as const))).values()],
    [data],
  )
  const recent = posts.slice(0, 3)
  const now = usePostExpiry(recent, refetch)
  const categories = useCategories()
  const names = useMemo(
    () => new Map(categories.data?.map(category => [category.id, category.nameAr || category.nameEn])),
    [categories.data],
  )

  if (isError) {
    return (
      <div className="client-requests-state" role="alert">
        <p>تعذّر تحميل طلباتك.</p>
        <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>إعادة المحاولة</button>
      </div>
    )
  }
  if (!data) {
    return (
      <>
        <SkeletonStatus label="جارٍ تحميل طلباتك…" />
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
        <p>لم تنشر أي طلب بعد. ابدأ بطلبك الأول وستصلك عروض المزودين خلال دقائق.</p>
        <Link className="landing-button landing-button-navy" to="/client/posts/new">أنشئ طلبك الأول <ArrowIcon /></Link>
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
  useSectionScroll()

  return (
    <div className="landing client-home client-landing" dir="rtl" lang="ar" id="top">
      <ClientHeader />

      <main>
        <section className="client-hero" style={{ '--client-hero-image': `url(${heroImage})` } as CSSProperties} aria-labelledby="client-landing-title">
          <div className="landing-container client-hero-inner">
            <h1 id="client-landing-title">أهلاً بك في أبشر</h1>
            <p>ماذا ننجز لك اليوم؟ اطلب مهمتك وقارن عروض المزودين.</p>
            <div className="client-landing-hero-actions">
              <Link className="landing-button landing-button-green landing-button-lg client-hero-cta" to="/client/posts/new">
                اطلب خدمة جديدة
                <ArrowIcon />
              </Link>
              <Link className="landing-button landing-button-lg client-landing-ghost" to="/client">
                متابعة طلباتي
              </Link>
            </div>
            <HeroStats />
          </div>
        </section>

        <section id="requests" className="landing-section landing-container" aria-labelledby="requests-title">
          <div className="client-landing-head">
            <div>
              <h2 id="requests-title" className="landing-title">آخر طلباتك</h2>
              <p className="landing-subtitle">تابع حالة طلباتك وعروض المزودين عليها</p>
            </div>
            <Link className="client-landing-more" to="/client">عرض كل الطلبات <ArrowIcon /></Link>
          </div>
          <RecentRequests />
        </section>

        <section id="how" className="landing-section landing-container" aria-labelledby="how-title">
          <h2 id="how-title" className="landing-title">كيف يعمل أبشر؟</h2>
          <p className="landing-subtitle">أربع خطوات بسيطة من نشر الطلب حتى إنجاز المهمة</p>
          <ol className="client-landing-steps">
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="client-landing-step-number" aria-hidden="true">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="clients" className="landing-section landing-container landing-feature" aria-labelledby="clients-title">
          <SkeletonImage className="landing-feature-image client-landing-photo" src={trustImage} alt="" width={575} height={518} />
          <div className="landing-feature-text">
            <h2 id="clients-title" className="landing-title">لماذا يختار العملاء أبشر؟</h2>
            <ul className="client-landing-trust">
              {trustPoints.map(point => (
                <li key={point.title}>
                  <span className="client-landing-trust-icon">{point.icon}</span>
                  <div><h3>{point.title}</h3><p>{point.text}</p></div>
                </li>
              ))}
            </ul>
            <Link className="landing-button landing-button-navy" to="/client/posts/new">اطلب خدمة الآن</Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  )
}
