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
import { useLang } from '../../shared/i18n/i18n'
import { InfoIcon, PageBody, PageHero } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function PostDetailsPage() {
  const { postId = '' } = useParams()
  const query = usePublicPost(postId)
  const now = useFeedExpiry(query.data ? [query.data] : [], query.refetch)
  const categoryName = useCategoryName()
  const { tr } = useLang()
  const title = query.data && !query.isError ? categoryName(query.data.category) : tr('تفاصيل الطلب', 'Request details')

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={title}
        subtitle={tr('راجع تفاصيل الطلب ثم قدّم أفضل سعر لديك.', 'Review the request, then offer your best price.')}
        back={{ to: '/provider/posts', label: tr('الطلبات المفتوحة', 'Open requests') }}
      />
      <PageBody>
        {!validPostId(postId) ? <p className="alert alert--error" role="alert">{tr('هذا الطلب غير متاح.', 'This request is not available.')}</p>
          : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
          : !query.data ? query.isPaused ? <p className="alert alert--loading" role="status">{tr('بانتظار الاتصال…', 'Waiting for a connection…')}</p>
            : <ContentSkeleton label={tr('جارٍ تحميل تفاصيل الطلب…', 'Loading request details…')} rows={2} />
          : (
            <div className="app-split">
              <div className="app-stack">
                {query.isFetching && <p className="alert alert--loading" role="status">{tr('جارٍ تحديث الطلب…', 'Updating the request…')}</p>}
                <PublicPostSummary post={query.data} title={title} />
                {!isOpenPost(query.data, now) && <p className="alert alert--warning" role="status">{tr('لم يعد هذا الطلب يستقبل عروضًا.', 'This request is no longer accepting offers.')}</p>}
                <p className="app-note"><InfoIcon />{tr('لا تظهر بيانات تواصل العميل وعنوانه التفصيلي إلا بعد أن يختار عرضك.', "The client's contact details and exact address appear only after they choose your offer.")}</p>
              </div>
              <aside className="app-card app-sticky app-offer-card" aria-label={tr('عرض السعر', 'Price offer')}>
                <OfferSubmission post={query.data} now={now} refreshing={query.isFetching} refreshPost={query.refetch} />
              </aside>
            </div>
          )}
      </PageBody>
    </>
  )
}
