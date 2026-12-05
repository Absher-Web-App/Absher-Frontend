import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useIsMutating, useQuery } from '@tanstack/react-query'
import { appConfig } from '../../../app/config'
import { useSession } from '../../../app/providers/session'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { useLang, type Text } from '../../../shared/i18n/i18n'
import { Skeleton } from '../../../shared/ui/Skeleton'
import { cancelAndReopenSource, completeAndRateSource, jobSource, offerActionSource, offersSource, paymentSource } from '../clientSources'
import { AcceptOfferDialog } from '../details/AcceptOfferDialog'
import { OfferCard } from '../details/OfferCard'
import { RequestStatusSteps } from '../details/RequestStatusSteps'
import { usePostOffers } from '../offers/offers.queries'
import { useOfferActions } from '../offers/offers.mutations'
import type { OfferSort, PostOffer } from '../offers/offers.types'
import { usePaymentHistory } from '../payments/payments.queries'
import { paymentStatusLabels } from '../payments/payments.labels'
import { usePostExpiry } from '../posts/usePostExpiry'
import { CompleteAndRateForm } from '../reviews/CompleteAndRateForm'
import { useCompleteAndRate } from '../reviews/reviews.mutations'
import { CancelAndReopenForm } from './CancelAndReopenForm'
import { JobLifecyclePanel } from './JobLifecyclePanel'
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
  const pageSize = 5
  const details = jobDetailsOptions(queryKeys.clientJob(owner, postId), postId, jobSource)
  const post = useQuery({ ...details, enabled: Boolean(owner) })
  usePostExpiry(post.data ? [post.data] : [], post.refetch)
  const offers = usePostOffers({ postId, page, pageSize, sort }, offersSource, post.data?.status === 'open' && !post.data.isExpired)
  const payments = usePaymentHistory(paymentSource)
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
  const history = payments.data?.filter(payment => payment.postId === postId) ?? []
  const held = !payments.isError && !payments.isFetching ? history.filter(payment => payment.status === 'held') : []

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

  return <>
    <RequestStatusSteps status={post.data.status} />

    {/* Cancel-and-reopen and complete-and-rate live in their own panel once a provider is chosen. */}
    {!isOpen && (
      <div className="post-lifecycle">
        <JobLifecyclePanel post={post.isFetching ? { ...post.data, providerContact: null } : post.data}
          cancelAndReopenForm={<CancelAndReopenForm post={post.data} heldAmount={held.length === 1 ? held[0].amount : undefined}
            isPending={pending || post.isFetching} onSubmit={cancellation.submit} />}
          completeAndRateForm={<CompleteAndRateForm post={post.data} isPending={pending || post.isFetching} onSubmit={completion.submit} />} />
      </div>
    )}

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
    </div>

    {history.length > 0 && (
      <section className="post-payments" aria-labelledby="post-payments-title">
        <h2 id="post-payments-title" className="landing-title">{tr('مدفوعات هذا الطلب :', 'Payments for this request:')}</h2>
        <ul>
          {history.map(payment => (
            <li key={payment.offerId}>
              <strong>{payment.amount}$</strong>
              <span>{t(paymentStatusLabels[payment.status])}{payment.settlementPending && tr(' · التسوية قيد الانتظار', ' · Settlement pending')}</span>
            </li>
          ))}
        </ul>
        <Link to="/client/payments">{tr('عرض سجل الدفع', 'View payment history')}</Link>
      </section>
    )}
    {confirming && (
      <AcceptOfferDialog offer={confirming} onClose={() => setConfirming(null)}
        onConfirm={() => { setConfirming(null); actions.submit({ offerId: confirming.id, action: 'accept' }) }} />
    )}
    {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls post={post.data} disabled={pending} /></Suspense>}
  </>
}
