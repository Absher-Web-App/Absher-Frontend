import { lazy, Suspense, useRef, useState } from 'react'
import { appConfig } from '../../app/config'
import { Link } from 'react-router'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { CalendarIcon, PinIcon } from '../../features/client/home/RequestCard'
import { requestBadge, requestLocation, requestTiming, timingBadge } from '../../features/client/home/requestFilters'
import { useCancelOpenPost, useMyPosts } from '../../features/client/posts/posts.queries'
import type { OwnedPostSummary } from '../../features/client/posts/posts.types'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { ApiError } from '../../shared/api/apiError'
import { Skeleton, SkeletonStatus } from '../../shared/ui/Skeleton'
import { EmptyState, PageBody, PageHero, ReceiptIcon, SectionHead, TagIcon } from '../../layouts/PageParts'

const MockControls = import.meta.env.DEV ? lazy(() => import('../../mocks/MockControls')) : null
const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

function PostCard({ post, now, title }: { post: OwnedPostSummary; now: number; title: string }) {
  const cancel = useCancelOpenPost()
  const [confirming, setConfirming] = useState(false)
  const submitting = useRef(false)
  const error = cancel.error
  const conflict = error instanceof ApiError && error.details.kind === 'http' && error.details.status === 409
  const badge = requestBadge(post, now)
  const timing = timingBadge(post)
  const location = requestLocation(post)

  function confirmCancellation() {
    if (submitting.current || post.status !== 'open') return
    submitting.current = true
    cancel.mutate(post.id, {
      onSettled: () => {
        submitting.current = false
        setConfirming(false)
      },
    })
  }

  return (
    <li className="client-request">
      <div className="client-request-head">
        <h3>{title}</h3>
        <div className="client-request-badges">
          <span className="client-badge client-badge-timing" data-tone={timing.tone}>{timing.label}</span>
          <span className="client-badge" data-tone={badge.tone}>{badge.label}</span>
        </div>
      </div>
      <p className="client-request-description">{post.description}</p>

      <div className="client-request-meta">
        <p><CalendarIcon />{requestTiming(post, now)}</p>
        <p><TagIcon />{post.offersCount} {post.offersCount === 1 ? 'عرض' : 'عروض'} من المزودين</p>
        <div className="client-request-row">
          {location ? <p><PinIcon />{location}</p> : <span />}
          <strong className="client-request-price" aria-label={`السعر الأقصى ${price.format(post.maxPrice)} دولار`}>
            {price.format(post.maxPrice)}$
          </strong>
        </div>
      </div>

      {confirming && post.status === 'open' && (
        <div className="app-confirm" role="group" aria-labelledby={`cancel-${post.id}`}>
          <p id={`cancel-${post.id}`} className="app-confirm-title">إلغاء الطلب نهائيًا؟</p>
          <p>سيتم رفض العروض المعلّقة، ولا يمكن التراجع عن هذا الإجراء.</p>
          <div className="app-actions">
            <button type="button" className="app-btn app-btn-danger" disabled={cancel.isPending} onClick={confirmCancellation}>
              {cancel.isPending ? 'جارٍ الإلغاء…' : 'تأكيد الإلغاء'}
            </button>
            <button type="button" className="app-btn app-btn-ghost" disabled={cancel.isPending} onClick={() => setConfirming(false)}>
              الإبقاء على الطلب
            </button>
          </div>
        </div>
      )}
      {error && <p className="alert alert--error" role="alert">{conflict ? 'تغيّر الطلب. راجع حالته الحالية.' : 'تعذّر تأكيد الإلغاء.'}</p>}

      <div className="app-card-foot">
        <Link className="landing-button landing-button-navy client-request-button" to={'/client/posts/' + encodeURIComponent(post.id)}>
          عرض التفاصيل
          <ArrowIcon />
        </Link>
        {post.status === 'open' && !confirming && (
          <button type="button" className="app-btn app-btn-danger" onClick={() => { cancel.reset(); setConfirming(true) }}>
            إلغاء الطلب
          </button>
        )}
      </div>
    </li>
  )
}

function CardsSkeleton() {
  return (
    <>
      <SkeletonStatus label="جارٍ تحميل طلباتك…" />
      <ul className="client-request-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className="client-request">
            <div className="client-request-head">
              <Skeleton style={{ width: '45%', height: 22 }} />
              <Skeleton style={{ width: 72, height: 24, borderRadius: 999 }} />
            </div>
            <Skeleton style={{ width: '90%', height: 14, marginTop: 18 }} />
            <Skeleton style={{ width: '70%', height: 14, marginTop: 10 }} />
            <Skeleton style={{ width: '100%', height: 44, marginTop: 28 }} />
          </li>
        ))}
      </ul>
    </>
  )
}

export function MyPostsPage() {
  const { data, isError, isFetchNextPageError, isFetching, isFetchingNextPage, isPaused, hasNextPage, fetchNextPage, refetch } = useMyPosts()
  const posts = [...new Map(data?.pages.flatMap(page => page.items.map(post => [post.id, post] as const))).values()]
  const now = usePostExpiry(posts, refetch)
  const categoryName = useCategoryName()

  return (
    <>
      <PageHero
        title="طلباتي"
        subtitle="كل طلباتك في مكان واحد: تابع العروض، وألغِ الطلبات المفتوحة التي لم تعد تحتاجها."
        actions={
          <Link className="landing-button landing-button-green" to="/client/posts/new">
            اطلب خدمة جديدة
            <ArrowIcon />
          </Link>
        }
      >
        {data && (
          <div className="app-hero-chips">
            <span className="app-hero-chip"><strong>{posts.length}</strong> طلب</span>
            <span className="app-hero-chip"><strong>{posts.filter(post => post.status === 'open').length}</strong> مفتوح لاستقبال العروض</span>
          </div>
        )}
      </PageHero>

      <PageBody>
        {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls /></Suspense>}
        <SectionHead title="جميع طلباتك" />
        {isError && !isFetchNextPageError ? (
          <EmptyState role="alert" title="تعذّر تحميل طلباتك.">
            <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>إعادة المحاولة</button>
          </EmptyState>
        ) : !data ? (
          isPaused ? <EmptyState role="status" title="بانتظار الاتصال لتحميل طلباتك…" /> : <CardsSkeleton />
        ) : posts.length === 0 && !hasNextPage ? (
          <EmptyState icon={<ReceiptIcon />} title="لا توجد لديك طلبات بعد.">
            <p>أنشئ طلبك الأول وسيبدأ المزودون بإرسال عروضهم خلال دقائق.</p>
            <Link className="landing-button landing-button-navy" to="/client/posts/new">أنشئ طلبك الأول</Link>
          </EmptyState>
        ) : (
          <>
            <ul className="client-request-grid">
              {posts.map(post => <PostCard key={post.id} post={post} now={now} title={categoryName(post.category)} />)}
            </ul>
            {isFetchNextPageError && <p className="alert alert--error" role="alert">تعذّر تحميل المزيد من الطلبات.</p>}
            {hasNextPage && (
              <div className="app-pager">
                <button type="button" className="app-pager-button" disabled={isFetching} onClick={() => void fetchNextPage()}>
                  {isFetchingNextPage ? 'جارٍ تحميل المزيد…' : 'عرض المزيد من الطلبات'}
                </button>
              </div>
            )}
          </>
        )}
      </PageBody>
    </>
  )
}
