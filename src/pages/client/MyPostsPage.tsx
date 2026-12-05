import { lazy, Suspense, useRef, useState } from 'react'
import { appConfig } from '../../app/config'
import { Link } from 'react-router'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { CalendarIcon, PinIcon } from '../../features/client/home/RequestCard'
import { maxPriceLabel, requestBadge, requestLocation, requestTiming, timingBadge } from '../../features/client/home/requestFilters'
import { useCancelOpenPost, useMyPosts } from '../../features/client/posts/posts.queries'
import type { OwnedPostSummary } from '../../features/client/posts/posts.types'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { ApiError } from '../../shared/api/apiError'
import { useLang } from '../../shared/i18n/i18n'
import { Skeleton, SkeletonStatus } from '../../shared/ui/Skeleton'
import { EmptyState, PageBody, PageHero, ReceiptIcon, SectionHead, TagIcon } from '../../layouts/PageParts'

const MockControls = import.meta.env.DEV ? lazy(() => import('../../mocks/MockControls')) : null
const price = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

function PostCard({ post, now, title }: { post: OwnedPostSummary; now: number; title: string }) {
  const { tr } = useLang()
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
        <p><TagIcon />{tr(
          `${post.offersCount} ${post.offersCount === 1 ? 'عرض' : 'عروض'} من المزودين`,
          `${post.offersCount} ${post.offersCount === 1 ? 'offer' : 'offers'} from providers`,
        )}</p>
        <div className="client-request-row">
          {location ? <p><PinIcon />{location}</p> : <span />}
          <strong className="client-request-price" aria-label={maxPriceLabel(post.maxPrice)}>
            {price.format(post.maxPrice)}$
          </strong>
        </div>
      </div>

      {confirming && post.status === 'open' && (
        <div className="app-confirm" role="group" aria-labelledby={`cancel-${post.id}`}>
          <p id={`cancel-${post.id}`} className="app-confirm-title">{tr('إلغاء الطلب نهائيًا؟', 'Cancel this request for good?')}</p>
          <p>{tr('سيتم رفض العروض المعلّقة، ولا يمكن التراجع عن هذا الإجراء.', 'Pending offers will be declined. This cannot be undone.')}</p>
          <div className="app-actions">
            <button type="button" className="app-btn app-btn-danger" disabled={cancel.isPending} onClick={confirmCancellation}>
              {cancel.isPending ? tr('جارٍ الإلغاء…', 'Cancelling…') : tr('تأكيد الإلغاء', 'Confirm cancellation')}
            </button>
            <button type="button" className="app-btn app-btn-ghost" disabled={cancel.isPending} onClick={() => setConfirming(false)}>
              {tr('الإبقاء على الطلب', 'Keep request')}
            </button>
          </div>
        </div>
      )}
      {error && <p className="alert alert--error" role="alert">{conflict
        ? tr('تغيّر الطلب. راجع حالته الحالية.', 'This request has changed. Check its current status.')
        : tr('تعذّر تأكيد الإلغاء.', "Couldn't confirm the cancellation.")}</p>}

      <div className="app-card-foot">
        <Link className="landing-button landing-button-navy client-request-button" to={'/client/posts/' + encodeURIComponent(post.id)}>
          {tr('عرض التفاصيل', 'View details')}
          <ArrowIcon />
        </Link>
        {post.status === 'open' && !confirming && (
          <button type="button" className="app-btn app-btn-danger" onClick={() => { cancel.reset(); setConfirming(true) }}>
            {tr('إلغاء الطلب', 'Cancel request')}
          </button>
        )}
      </div>
    </li>
  )
}

function CardsSkeleton() {
  const { tr } = useLang()
  return (
    <>
      <SkeletonStatus label={tr('جارٍ تحميل طلباتك…', 'Loading your requests…')} />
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
  const { lang, tr } = useLang()
  const { data, isError, isFetchNextPageError, isFetching, isFetchingNextPage, isPaused, hasNextPage, fetchNextPage, refetch } = useMyPosts()
  const posts = [...new Map(data?.pages.flatMap(page => page.items.map(post => [post.id, post] as const))).values()]
  const now = usePostExpiry(posts, refetch)
  const arabicName = useCategoryName()
  // The API gives both names; the posts carry only the English one.
  const categoryName = (category: OwnedPostSummary['category']) => lang === 'en' ? category.nameEn : arabicName(category)

  return (
    <>
      <PageHero
        title={tr('طلباتي', 'My requests')}
        subtitle={tr('كل طلباتك في مكان واحد: تابع العروض، وألغِ الطلبات المفتوحة التي لم تعد تحتاجها.', 'All your requests in one place: follow offers and cancel open requests you no longer need.')}
        actions={
          <Link className="landing-button landing-button-green" to="/client/posts/new">
            {tr('اطلب خدمة جديدة', 'Request a new service')}
            <ArrowIcon />
          </Link>
        }
      >
        {data && (
          <div className="app-hero-chips">
            <span className="app-hero-chip"><strong>{posts.length}</strong> {tr('طلب', posts.length === 1 ? 'request' : 'requests')}</span>
            <span className="app-hero-chip"><strong>{posts.filter(post => post.status === 'open').length}</strong> {tr('مفتوح لاستقبال العروض', 'open for offers')}</span>
          </div>
        )}
      </PageHero>

      <PageBody>
        {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls /></Suspense>}
        <SectionHead title={tr('جميع طلباتك', 'All your requests')} />
        {isError && !isFetchNextPageError ? (
          <EmptyState role="alert" title={tr('تعذّر تحميل طلباتك.', "Couldn't load your requests.")}>
            <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
          </EmptyState>
        ) : !data ? (
          isPaused ? <EmptyState role="status" title={tr('بانتظار الاتصال لتحميل طلباتك…', 'Waiting for a connection to load your requests…')} /> : <CardsSkeleton />
        ) : posts.length === 0 && !hasNextPage ? (
          <EmptyState icon={<ReceiptIcon />} title={tr('لا توجد لديك طلبات بعد.', "You don't have any requests yet.")}>
            <p>{tr('أنشئ طلبك الأول وسيبدأ المزودون بإرسال عروضهم خلال دقائق.', 'Create your first request and providers will start sending offers within minutes.')}</p>
            <Link className="landing-button landing-button-navy" to="/client/posts/new">{tr('أنشئ طلبك الأول', 'Create your first request')}</Link>
          </EmptyState>
        ) : (
          <>
            <ul className="client-request-grid">
              {posts.map(post => <PostCard key={post.id} post={post} now={now} title={categoryName(post.category)} />)}
            </ul>
            {isFetchNextPageError && <p className="alert alert--error" role="alert">{tr('تعذّر تحميل المزيد من الطلبات.', "Couldn't load more requests.")}</p>}
            {hasNextPage && (
              <div className="app-pager">
                <button type="button" className="app-pager-button" disabled={isFetching} onClick={() => void fetchNextPage()}>
                  {isFetchingNextPage ? tr('جارٍ تحميل المزيد…', 'Loading more…') : tr('عرض المزيد من الطلبات', 'Show more requests')}
                </button>
              </div>
            )}
          </>
        )}
      </PageBody>
    </>
  )
}
