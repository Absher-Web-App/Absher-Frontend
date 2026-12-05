import { useParams } from 'react-router'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { validPostId } from '../../features/provider/feed/postDetails.api'
import { usePublicPost } from '../../features/provider/feed/postDetails.queries'
import { PublicPostSummary } from '../../features/provider/feed/PublicPostSummary'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { useFeedExpiry } from '../../features/provider/feed/useFeedExpiry'
import { isOpenPost } from '../../features/provider/feed/feed.types'
import { OfferSubmission } from '../../features/provider/offers/OfferSubmission'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { InfoIcon, PageBody, PageHero } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function PostDetailsPage() {
  const { postId = '' } = useParams()
  const query = usePublicPost(postId)
  const now = useFeedExpiry(query.data ? [query.data] : [], query.refetch)
  const categoryName = useCategoryName()
  const title = query.data && !query.isError ? categoryName(query.data.category) : 'تفاصيل الطلب'

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={title}
        subtitle="راجع تفاصيل الطلب ثم قدّم أفضل سعر لديك."
        back={{ to: '/provider/posts', label: 'الطلبات المفتوحة' }}
      />
      <PageBody>
        {!validPostId(postId) ? <p className="alert alert--error" role="alert">هذا الطلب غير متاح.</p>
          : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
          : !query.data ? query.isPaused ? <p className="alert alert--loading" role="status">بانتظار الاتصال…</p> : <ContentSkeleton label="جارٍ تحميل تفاصيل الطلب…" rows={2} />
          : (
            <div className="app-split">
              <div className="app-stack">
                {query.isFetching && <p className="alert alert--loading" role="status">جارٍ تحديث الطلب…</p>}
                <PublicPostSummary post={query.data} title={title} />
                {!isOpenPost(query.data, now) && <p className="alert alert--warning" role="status">لم يعد هذا الطلب يستقبل عروضًا.</p>}
                <p className="app-note"><InfoIcon />لا تظهر بيانات تواصل العميل وعنوانه التفصيلي إلا بعد أن يختار عرضك.</p>
              </div>
              <aside className="app-card app-sticky app-offer-card" aria-label="عرض السعر">
                <OfferSubmission post={query.data} now={now} refreshing={query.isFetching} refreshPost={query.refetch} />
              </aside>
            </div>
          )}
      </PageBody>
    </>
  )
}
