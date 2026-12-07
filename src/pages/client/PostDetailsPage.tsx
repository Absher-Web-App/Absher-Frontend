import { lazy, Suspense, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { appConfig } from '../../app/config'
import heroImage from '../../assets/client/requests-hero.webp'
import { useCategories } from '../../features/categories/categories.queries'
import { RequestInfoCard } from '../../features/client/details/RequestInfoCard'
import { ClientHeader } from '../../features/client/home/ClientHeader'
import { PostLifecycleSlot } from '../../features/client/posts/PostLifecycleSlot'
import { usePostDetails } from '../../features/client/posts/posts.queries'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { HeroStats } from '../../features/landing/components/HeroStats'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { ApiError } from '../../shared/api/apiError'
import { useLang } from '../../shared/i18n/i18n'
import '../public/LandingPage.css'
import './ClientHomePage.css'
import './PostDetailsPage.css'

// Demo only: a mock card form after posting. Never bundled outside dev builds on the mock API.
const DemoCardDialog = import.meta.env.DEV && appConfig.useMockApi
  ? lazy(() => import('../../features/client/payments/DemoCardDialog'))
  : null

export function PostDetailsPage() {
  const { lang, tr } = useLang()
  const { postId } = useParams()
  const { state, pathname } = useLocation()
  const navigate = useNavigate()
  const { data: post, error, isPending, isPaused, isFetching, refetch } = usePostDetails(postId)
  const now = usePostExpiry(post ? [post] : [], refetch)
  const categories = useCategories()
  const category = categories.data?.find(item => item.id === post?.category.id)

  let content
  if (isPending) {
    content = <p className="post-details-state" role="status">{isPaused
      ? tr('بانتظار الاتصال لتحميل الطلب…', 'Waiting for a connection to load the request…')
      : tr('جارٍ تحميل الطلب…', 'Loading the request…')}</p>
  } else if (error || !post) {
    const unavailable = error instanceof ApiError && error.details.kind === 'http' &&
      (error.details.status === 403 || error.details.status === 404)
    content = (
      <div className="post-details-state" role="alert">
        <p>{unavailable ? tr('هذا الطلب غير متاح.', 'This request is unavailable.') : tr('تعذّر تحميل الطلب.', "Couldn't load the request.")}</p>
        {!unavailable && (
          <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>
            {tr('إعادة المحاولة', 'Try again')}
          </button>
        )}
      </div>
    )
  } else {
    const title = category ? (lang === 'en' ? category.nameEn : category.nameAr || category.nameEn) : post.category.nameEn
    content = <>
      {state?.published === true && <p className="alert alert--success" role="status">{tr('تم نشر طلبك. ستصلك عروض المزودين هنا.', 'Your request is posted. Provider offers will appear here.')}</p>}
      <PostLifecycleSlot postId={post.id} info={<RequestInfoCard post={post} title={title} slug={category?.slug} now={now} />} />
      {DemoCardDialog && state?.published === true && state?.cardAsked !== true && post.status === 'open' && (
        <Suspense fallback={null}>
          <DemoCardDialog amount={post.maxPrice}
            onClose={() => navigate(pathname, { replace: true, state: { published: true, cardAsked: true } })} />
        </Suspense>
      )}
    </>
  }

  return (
    <div className="landing client-home post-details" id="top">
      <ClientHeader />

      <main>
        <section className="client-hero" style={{ '--client-hero-image': `url(${heroImage})` } as CSSProperties} aria-labelledby="post-hero-title">
          <div className="landing-container client-hero-inner">
            <h1 id="post-hero-title">{post && post.status !== 'open'
              ? tr('تابع طلبك لحظة بلحظة', 'Follow your request every step of the way')
              : tr('اختر العرض الأنسب لمهمتك', 'Choose the best offer for your task')}</h1>
            <p>{tr('قارن بين مزودي الخدمة قبل اعتماد العرض.', 'Compare providers before you accept an offer.')}</p>
            <Link className="landing-button landing-button-green landing-button-lg client-hero-cta" to="/client">
              {tr('عودة لصفحة الطلبات', 'Back to my requests')}
              <ArrowIcon />
            </Link>
            <HeroStats />
          </div>
        </section>

        <div className="landing-container post-details-body">{content}</div>
      </main>

      <LandingFooter />
    </div>
  )
}
