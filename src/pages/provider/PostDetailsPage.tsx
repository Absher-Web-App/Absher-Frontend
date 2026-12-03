import { Link, useParams } from 'react-router'
import { validPostId } from '../../features/provider/feed/postDetails.api'
import { usePublicPost } from '../../features/provider/feed/postDetails.queries'
import { PublicPostSummary } from '../../features/provider/feed/PublicPostSummary'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { useFeedExpiry } from '../../features/provider/feed/useFeedExpiry'
import { isOpenPost } from '../../features/provider/feed/feed.types'
import { OfferSubmission } from '../../features/provider/offers/OfferSubmission'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

export function PostDetailsPage() {
  const { postId = '' } = useParams()
  const query = usePublicPost(postId)
  const now = useFeedExpiry(query.data ? [query.data] : [], query.refetch)
  return (
    <>
      <h1>{query.data && !query.isError ? query.data.category.nameEn : 'تفاصيل الطلب'}</h1>
      <p><Link to="/provider/posts">→ الطلبات المفتوحة</Link></p>
      {!validPostId(postId) ? <p className="alert alert--error" role="alert">هذا الطلب غير متاح.</p>
        : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        : !query.data ? query.isPaused ? <p className="alert alert--loading" role="status">بانتظار الاتصال…</p> : <ContentSkeleton label="جارٍ تحميل تفاصيل الطلب…" rows={2} />
        : <>
            {query.isFetching && <p className="alert alert--loading" role="status">جارٍ تحديث الطلب…</p>}
            <PublicPostSummary post={query.data} />
            {!isOpenPost(query.data, now) && <p className="alert alert--warning" role="status">لم يعد هذا الطلب يستقبل عروضًا.</p>}
            <OfferSubmission post={query.data} now={now} refreshing={query.isFetching} refreshPost={query.refetch} />
          </>}
    </>
  )
}
