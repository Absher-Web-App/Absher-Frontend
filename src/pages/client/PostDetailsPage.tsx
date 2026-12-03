import type { CSSProperties } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import heroImage from '../../assets/client/requests-hero.webp'
import { useCategories } from '../../features/categories/categories.queries'
import { RequestInfoCard } from '../../features/client/details/RequestInfoCard'
import { ClientHeader } from '../../features/client/home/ClientHeader'
import { PostLifecycleSlot } from '../../features/client/posts/PostLifecycleSlot'
import { ChatPostLink } from '../../features/chat/components/ChatLinks'
import { usePostDetails } from '../../features/client/posts/posts.queries'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { HeroStats } from '../../features/landing/components/HeroStats'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { ApiError } from '../../shared/api/apiError'
import '../public/LandingPage.css'
import './ClientHomePage.css'
import './PostDetailsPage.css'

export function PostDetailsPage() {
  const { postId } = useParams()
  const { state } = useLocation()
  const { data: post, error, isPending, isPaused, isFetching, refetch } = usePostDetails(postId)
  const now = usePostExpiry(post ? [post] : [], refetch)
  const categories = useCategories()
  const category = categories.data?.find(item => item.id === post?.category.id)

  let content
  if (isPending) {
    content = <p className="post-details-state" role="status">{isPaused ? 'بانتظار الاتصال لتحميل الطلب…' : 'جارٍ تحميل الطلب…'}</p>
  } else if (error || !post) {
    const unavailable = error instanceof ApiError && error.details.kind === 'http' &&
      (error.details.status === 403 || error.details.status === 404)
    content = (
      <div className="post-details-state" role="alert">
        <p>{unavailable ? 'هذا الطلب غير متاح.' : 'تعذّر تحميل الطلب.'}</p>
        {!unavailable && (
          <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>
            إعادة المحاولة
          </button>
        )}
      </div>
    )
  } else {
    const title = category ? category.nameAr || category.nameEn : post.category.nameEn
    content = <>
      {state?.published === true && <p className="alert alert--success" role="status">تم نشر طلبك. ستصلك عروض المزودين هنا.</p>}
      <PostLifecycleSlot postId={post.id} info={<RequestInfoCard post={post} title={title} slug={category?.slug} now={now} />} />
      {post.status !== 'open' && <ChatPostLink postId={post.id} />}
    </>
  }

  return (
    <div className="landing client-home post-details" dir="rtl" lang="ar" id="top">
      <ClientHeader />

      <main>
        <section className="client-hero" style={{ '--client-hero-image': `url(${heroImage})` } as CSSProperties} aria-labelledby="post-hero-title">
          <div className="landing-container client-hero-inner">
            <h1 id="post-hero-title">اختر العرض الأنسب لمهمتك</h1>
            <p>قارن بين مزودي الخدمة قبل اعتماد العرض.</p>
            <Link className="landing-button landing-button-green landing-button-lg client-hero-cta" to="/client">
              عودة لصفحة الطلبات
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
