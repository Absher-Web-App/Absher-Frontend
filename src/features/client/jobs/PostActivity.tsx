import { lazy, Suspense, useState, type ReactNode } from 'react'
import { useIsMutating, useQuery } from '@tanstack/react-query'
import { appConfig } from '../../../app/config'
import { useSession } from '../../../app/providers/session'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { useLang, type Text } from '../../../shared/i18n/i18n'
import { Skeleton } from '../../../shared/ui/Skeleton'
import { cancelAndReopenSource, completeAndRateSource, jobSource, offerActionSource, offersSource } from '../clientSources'
import { PostChat } from '../../chat/components/ChatLinks'
import { AcceptOfferDialog } from '../details/AcceptOfferDialog'
import { ApprovedProviderCard, GuaranteeAndActions } from '../details/ApprovedProvider'
import { OfferCard } from '../details/OfferCard'
import { RequestStatusSteps } from '../details/RequestStatusSteps'
import { usePostOffers } from '../offers/offers.queries'
import { useOfferActions } from '../offers/offers.mutations'
import type { OfferSort, PostOffer } from '../offers/offers.types'
import { usePostExpiry } from '../posts/usePostExpiry'
import { CompleteAndRateForm } from '../reviews/CompleteAndRateForm'
import { useCompleteAndRate } from '../reviews/reviews.mutations'
import { CancelAndReopenForm } from './CancelAndReopenForm'
import './JobLifecycle.css'
import { useCancelAndReopen } from './jobs.cancel.mutations'
import { jobDetailsOptions } from './jobs.queries'
import { getClientJobActions } from './jobs.rules'

const MockControls = import.meta.env.DEV ? lazy(() => import('../../../mocks/MockControls')) : null

// The backend sorts by price, rating and completed jobs; "الكل" keeps its default order.
const sortOptions: { sort?: OfferSort; label: Text }[] = [
  { label: { ar: 'الكل', en: 'All' } },
  { sort: 'avg_rating', label: { ar: 'التقييم', en: 'Rating' } },
  { sort: 'offered_price', label: { ar: 'السعر', en: 'Price' } },
  { sort: 'completed_jobs_count', label: { ar: 'الأكثر إنجازاً', en: 'Most completed' } },
]

/** Stepper, request summary and offers for one of the client's posts. `info` is the request card. */
export function PostActivity({ postId, info }: { postId: string; info: ReactNode }) {
  const { tr, t } = useLang()
  const session = useSession()
  const owner = session.status === 'authenticated' ? session.user.id : ''
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<OfferSort>()
  const [confirming, setConfirming] = useState<PostOffer | null>(null)
  const details = jobDetailsOptions(queryKeys.clientJob(owner, postId), postId, jobSource)
  const post = useQuery({ ...details, enabled: Boolean(owner) })
  usePostExpiry(post.data ? [post.data] : [], post.refetch)
  // Once a provider is chosen only the accepted offer matters; load one large page so it is always found.
  const pageSize = post.data && post.data.status !== 'open' ? 50 : 5
  const offers = usePostOffers({ postId, page, pageSize, sort }, offersSource, post.data?.status === 'open' && !post.data.isExpired)
  const related = [queryKeys.clientPosts(owner), queryKeys.clientPost(owner, postId), queryKeys.postOffers(owner, postId), queryKeys.clientPayments(owner),
    // Accepting opens the post's chat; cancelling or completing closes it.
    queryKeys.chatAccount(owner)]
  const actions = useOfferActions(postId, offerActionSource, related)
  const cancellation = useCancelAndReopen(details, cancelAndReopenSource, related)
  const completion = useCompleteAndRate(details, completeAndRateSource, related)
  const pending = useIsMutating({ predicate: mutation => {
    const key = mutation.options.mutationKey
    return key?.[0] === 'client' && key[1] === owner && key.includes(postId)
  } }) > 0
  const canManage = Boolean(post.data && getClientJobActions(post.data).includes('manageOffers') && !post.isError && !offers.isError)

  if (!post.data || post.isError) return (
    <div className="post-details-state" role={post.isError ? 'alert' : 'status'}>
      <p>{post.isError ? tr('تعذّر تحميل حالة الطلب.', "Couldn't load the request status.") : tr('جارٍ تحميل حالة الطلب…', 'Loading the request status…')}</p>
      {post.isError && (
        <button type="button" className="landing-button landing-button-navy" disabled={post.isFetching} onClick={() => { void post.refetch() }}>
          {tr('إعادة المحاولة', 'Try again')}
        </button>
      )}
    </div>
  )

  const isOpen = post.data.status === 'open'
  const totalPages = Math.max(1, Math.ceil((offers.data?.total ?? 0) / pageSize))
  const guarantee = (amount: number | undefined) => (
    <GuaranteeAndActions post={post.data} amount={amount}
      cancelError={cancellation.error?.message} completeError={completion.error?.message}
      cancelForm={close => <CancelAndReopenForm post={post.data}
        isPending={pending || post.isFetching} onSubmit={cancellation.submit} onBack={close} />}
      completeForm={<CompleteAndRateForm post={post.data} isPending={pending || post.isFetching} onSubmit={completion.submit} />} />
  )
  // After acceptance the other providers drop away and only the approved one stays on the page.
  const approved = isOpen ? undefined : offers.data?.items.find(offer => offer.status === 'accepted' ||
    (post.data.assignedProviderId != null && offer.provider.id === post.data.assignedProviderId))

  return <>
    <RequestStatusSteps status={post.data.status} />

    <div className="post-details-alerts">
      {actions.error && <p className="alert alert--error" role="alert">{tr('تعذّر تأكيد قرارك بشأن العرض. راجع حالة الطلب الحالية.', "Couldn't confirm your decision on the offer. Check the request's current status.")}</p>}
      {cancellation.error && <p className="alert alert--error" role="alert">{cancellation.error.message}</p>}
      {completion.error && <p className="alert alert--error" role="alert">{completion.error.message}</p>}
      {completion.rating && <p className="alert alert--success" role="status">{tr('تم إرسال التقييم:', 'Rating submitted:')} {completion.rating} / 5</p>}
      {pending && <p className="alert alert--loading" role="status">{tr('جارٍ تحديث الطلب…', 'Updating the request…')}</p>}
    </div>

    <div className="post-details-grid">
      <section className="post-details-info" aria-labelledby="post-info-title">
        <h2 id="post-info-title" className="landing-title">{tr('معلومات الطلب :', 'Request details:')}</h2>
        {info}
      </section>

      {approved ? (
        <section className="post-details-offers" aria-labelledby="post-offers-title">
          <h2 id="post-offers-title" className="landing-title">{tr('مزوّد الخدمة المعتمد :', 'Approved provider:')}</h2>
          {/* A refetch can briefly carry stale contact details, so the phone hides until it settles. */}
          <ApprovedProviderCard offer={approved} post={post.data} hidePhone={post.isFetching} />
          <PostChat postId={postId} />
          {guarantee(post.data.acceptedAmount ?? approved.offeredPrice)}
        </section>
      ) : (
        <section className="post-details-offers" aria-labelledby="post-offers-title">
          <h2 id="post-offers-title" className="landing-title">{canManage ? tr('اختيار المزوّد حسب :', 'Choose a provider by:') : tr('العروض :', 'Offers:')}</h2>

          <div className="client-filters post-offer-sort" role="group" aria-label={tr('ترتيب العروض', 'Sort offers')}>
            {sortOptions.map(option => (
              <button key={option.label.en} type="button" aria-pressed={sort === option.sort}
                onClick={() => { setSort(option.sort); setPage(1) }}>
                {t(option.label)}
              </button>
            ))}
          </div>

          {offers.isError ? (
            <div className="post-details-state" role="alert">
              <p>{tr('تعذّر تحميل العروض.', "Couldn't load offers.")}</p>
              <button type="button" className="landing-button landing-button-navy" disabled={offers.isFetching} onClick={() => { void offers.refetch() }}>
                {tr('إعادة المحاولة', 'Try again')}
              </button>
            </div>
          ) : !offers.data ? (
            <ul className="post-offer-list" aria-busy="true">
              <li className="post-offer" role="status" aria-label={tr('جارٍ تحميل العروض…', 'Loading offers…')}>
                <Skeleton style={{ width: '40%', height: 20 }} />
                <Skeleton style={{ width: '60%', height: 14, marginTop: 12 }} />
                <Skeleton style={{ width: 240, height: 36, marginTop: 20 }} />
              </li>
            </ul>
          ) : offers.data.items.length === 0 ? (
            <p className="post-details-state">
              {page > 1 ? tr('لا توجد عروض في هذه الصفحة.', 'No offers on this page.')
                : isOpen && !post.data.isExpired ? tr('لم تصل أي عروض بعد. ستظهر عروض المزودين هنا فور وصولها.', 'No offers yet. Provider offers will appear here as soon as they arrive.')
                : post.data.isExpired ? tr('انتهت صلاحية هذا الطلب ولم يعد يستقبل عروضاً.', 'This request has expired and no longer accepts offers.')
                : tr('لا توجد عروض لهذا الطلب.', 'There are no offers for this request.')}
            </p>
          ) : (
            <>
              {isOpen && post.data.isExpired && <p className="post-details-note">{tr('انتهت صلاحية هذا الطلب ولا يمكن قبول عروض جديدة.', 'This request has expired, so new offers cannot be accepted.')}</p>}
              <ul className="post-offer-list">
                {offers.data.items.map(offer => (
                  <OfferCard key={offer.id} offer={offer} canDecide={canManage}
                    disabled={pending || post.isFetching || offers.isFetching}
                    onAccept={() => setConfirming(offer)}
                    onDecline={() => actions.submit({ offerId: offer.id, action: 'decline' })} />
                ))}
              </ul>
              {totalPages > 1 && (
                <nav className="post-offer-pages" aria-label={tr('صفحات العروض', 'Offer pages')}>
                  <button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>{tr('السابق', 'Previous')}</button>
                  <span>{tr(`صفحة ${page} من ${totalPages}`, `Page ${page} of ${totalPages}`)}</span>
                  <button type="button" disabled={page >= totalPages} onClick={() => setPage(value => value + 1)}>{tr('التالي', 'Next')}</button>
                </nav>
              )}
            </>
          )}
        </section>
      )}
    </div>

    {/* No accepted offer to sit beside (e.g. an old cancelled request): the chat history goes under the grid. */}
    {!isOpen && !approved && (offers.data || offers.isError) && <>
      <PostChat postId={postId} />
      {guarantee(post.data.acceptedAmount ?? undefined)}
    </>}

    {confirming && (
      <AcceptOfferDialog offer={confirming} onClose={() => setConfirming(null)}
        onConfirm={() => { setConfirming(null); actions.submit({ offerId: confirming.id, action: 'accept' }) }} />
    )}
    {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls post={post.data} disabled={pending} /></Suspense>}
  </>
}

