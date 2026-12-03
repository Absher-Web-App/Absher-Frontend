import { lazy, Suspense, useRef, useState } from 'react'
import { appConfig } from '../../app/config'
import { Link } from 'react-router'
import { useCancelOpenPost, useMyPosts } from '../../features/client/posts/posts.queries'
import type { OwnedPostSummary } from '../../features/client/posts/posts.types'
import { postStatusLabel } from '../../features/client/posts/postStatus'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { ApiError } from '../../shared/api/apiError'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

const MockControls = import.meta.env.DEV ? lazy(() => import('../../mocks/MockControls')) : null

function PostRow({ post, now }: { post: OwnedPostSummary; now: number }) {
  const cancel = useCancelOpenPost()
  const [confirming, setConfirming] = useState(false)
  const submitting = useRef(false)
  const date = post.timingType === 'asap' ? post.expiresAt : post.scheduledAt
  const error = cancel.error
  const conflict = error instanceof ApiError && error.details.kind === 'http' && error.details.status === 409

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
    <li>
      <h2><Link to={'/client/posts/' + encodeURIComponent(post.id)}>{post.category.nameEn}</Link></h2>
      <p>{post.description.length > 180 ? post.description.slice(0, 180) + '…' : post.description}</p>
      <p>{postStatusLabel(post, now)} · {post.offersCount} {post.offersCount === 1 ? 'عرض' : 'عروض'}</p>
      <p>السعر الأقصى {post.maxPrice.toLocaleString()}</p>
      <p>
        {post.timingType === 'asap' ? 'بأسرع وقت' : 'مجدول'}
        {date && <>{post.timingType === 'asap' ? ' · ينتهي استقبال العروض ' : ' · '}<time dateTime={date}>{new Date(date).toLocaleString()}</time></>}
      </p>
      {post.status === 'open' && (
        confirming ? (
          <fieldset disabled={cancel.isPending}>
            <legend>إلغاء الطلب نهائيًا؟</legend>
            <p>سيتم رفض العروض المعلّقة، ولا يمكن التراجع عن هذا الإجراء.</p>
            <button type="button" onClick={() => setConfirming(false)}>الإبقاء على الطلب</button>{' '}
            <button type="button" onClick={confirmCancellation}>
              {cancel.isPending ? 'جارٍ الإلغاء…' : 'تأكيد الإلغاء'}
            </button>
          </fieldset>
        ) : (
          <button type="button" onClick={() => { cancel.reset(); setConfirming(true) }}>إلغاء الطلب</button>
        )
      )}
      {error && <p className="alert alert--error" role="alert">{conflict ? 'تغيّر الطلب. راجع حالته الحالية.' : 'تعذّر تأكيد الإلغاء.'}</p>}
    </li>
  )
}

export function MyPostsPage() {
  const { data, isError, isFetchNextPageError, isFetching, isFetchingNextPage, isPaused, hasNextPage, fetchNextPage, refetch } = useMyPosts()
  const posts = [...new Map(data?.pages.flatMap(page => page.items.map(post => [post.id, post] as const))).values()]
  const now = usePostExpiry(posts, refetch)

  return (
    <>
      <h1>طلباتي</h1>
      {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls /></Suspense>}
      {isError && !isFetchNextPageError ? (
        <div className="alert alert--error" role="alert">
          <p>تعذّر تحميل طلباتك.</p>
          <button type="button" disabled={isFetching} onClick={() => { void refetch() }}>إعادة المحاولة</button>
        </div>
      ) : !data ? (
        isPaused ? <p className="alert alert--loading" role="status">بانتظار الاتصال لتحميل طلباتك…</p> : <ContentSkeleton label="جارٍ تحميل طلباتك…" />
      ) : posts.length === 0 && !hasNextPage ? (
        <p>لا توجد لديك طلبات بعد. <Link to="/client/posts/new">أنشئ طلبك الأول</Link></p>
      ) : (
        <>
          <ul>{posts.map(post => <PostRow key={post.id} post={post} now={now} />)}</ul>
          {isFetchNextPageError && <p className="alert alert--error" role="alert">تعذّر تحميل المزيد من الطلبات.</p>}
          {hasNextPage && <button type="button" disabled={isFetching} onClick={() => void fetchNextPage()}>
            {isFetchingNextPage ? 'جارٍ تحميل المزيد…' : 'عرض المزيد من الطلبات'}
          </button>}
        </>
      )}
    </>
  )
}
