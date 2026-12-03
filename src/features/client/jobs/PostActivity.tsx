import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useIsMutating, useQuery } from '@tanstack/react-query'
import { appConfig } from '../../../app/config'
import { useSession } from '../../../app/providers/session'
import { queryKeys } from '../../../shared/lib/queryKeys'
import { Skeleton } from '../../../shared/ui/Skeleton'
import { cancelAndReopenSource, completeAndRateSource, jobSource, offerActionSource, offersSource, paymentSource } from '../clientSources'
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
const sortOptions: { sort?: OfferSort; label: string }[] = [
  { label: 'الكل' },
  { sort: 'avg_rating', label: 'التقييم' },
  { sort: 'offered_price', label: 'السعر' },
  { sort: 'completed_jobs_count', label: 'الأكثر إنجازاً' },
]

function confirmAccept(offer: PostOffer) {
  return window.confirm(
    `قبول عرض ${offer.provider.displayName} بسعر ${offer.offeredPrice}$؟\n\n` +
    `سيتم حجز ${offer.offeredPrice}$ وإظهار بيانات التواصل بعد التأكيد.\n` +
    'الإلغاء قبل انطلاق المزود: استرداد كامل. بعد انطلاقه: استرداد 50% و50% للمزود. لا يمكن الإلغاء بعد بدء العمل.\n' +
    'تتم معالجة المبالغ المستردة والمدفوعات لاحقاً.',
  )
}

/** Stepper, request summary and offers for one of the client's posts. `info` is the request card. */
export function PostActivity({ postId, info }: { postId: string; info: ReactNode }) {
  const session = useSession()
  const owner = session.status === 'authenticated' ? session.user.id : ''
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<OfferSort>()
  const pageSize = 5
  const details = jobDetailsOptions(queryKeys.clientJob(owner, postId), postId, jobSource)
  const post = useQuery({ ...details, enabled: Boolean(owner) })
  usePostExpiry(post.data ? [post.data] : [], post.refetch)
  const offers = usePostOffers({ postId, page, pageSize, sort }, offersSource, post.data?.status === 'open' && !post.data.isExpired)
  const payments = usePaymentHistory(paymentSource)
  const related = [queryKeys.clientPosts(owner), queryKeys.clientPost(owner, postId), queryKeys.postOffers(owner, postId), queryKeys.clientPayments(owner)]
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
      <p>{post.isError ? 'تعذّر تحميل حالة الطلب.' : 'جارٍ تحميل حالة الطلب…'}</p>
      {post.isError && (
        <button type="button" className="landing-button landing-button-navy" disabled={post.isFetching} onClick={() => { void post.refetch() }}>
          إعادة المحاولة
        </button>
      )}
    </div>
  )

  const isOpen = post.data.status === 'open'
  const totalPages = Math.max(1, Math.ceil((offers.data?.total ?? 0) / pageSize))

  return <>
    <RequestStatusSteps status={post.data.status} />

    {/* Cancel-and-reopen and complete-and-rate stay in their existing (English) panel once a provider is chosen. */}
    {!isOpen && (
      <div className="post-lifecycle" lang="en" dir="ltr">
        <JobLifecyclePanel post={post.isFetching ? { ...post.data, providerContact: null } : post.data}
          cancelAndReopenForm={<CancelAndReopenForm post={post.data} heldAmount={held.length === 1 ? held[0].amount : undefined}
            isPending={pending || post.isFetching} onSubmit={cancellation.submit} />}
          completeAndRateForm={<CompleteAndRateForm post={post.data} isPending={pending || post.isFetching} onSubmit={completion.submit} />} />
      </div>
    )}

    <div className="post-details-alerts">
      {actions.error && <p className="alert alert--error" role="alert">تعذّر تأكيد قرارك بشأن العرض. راجع حالة الطلب الحالية.</p>}
      {cancellation.error && <p className="alert alert--error" role="alert">{cancellation.error.message}</p>}
      {completion.error && <p className="alert alert--error" role="alert">{completion.error.message}</p>}
      {completion.rating && <p className="alert alert--success" role="status">تم إرسال التقييم: {completion.rating} / 5</p>}
      {pending && <p className="alert alert--loading" role="status">جارٍ تحديث الطلب…</p>}
    </div>

    <div className="post-details-grid">
      <section className="post-details-info" aria-labelledby="post-info-title">
        <h2 id="post-info-title" className="landing-title">معلومات الطلب :</h2>
        {info}
      </section>

      <section className="post-details-offers" aria-labelledby="post-offers-title">
        <h2 id="post-offers-title" className="landing-title">{canManage ? 'اختيار المزوّد حسب :' : 'العروض :'}</h2>

        <div className="client-filters post-offer-sort" role="group" aria-label="ترتيب العروض">
          {sortOptions.map(option => (
            <button key={option.label} type="button" aria-pressed={sort === option.sort}
              onClick={() => { setSort(option.sort); setPage(1) }}>
              {option.label}
            </button>
          ))}
        </div>

        {offers.isError ? (
          <div className="post-details-state" role="alert">
            <p>تعذّر تحميل العروض.</p>
            <button type="button" className="landing-button landing-button-navy" disabled={offers.isFetching} onClick={() => { void offers.refetch() }}>
              إعادة المحاولة
            </button>
          </div>
        ) : !offers.data ? (
          <ul className="post-offer-list" aria-busy="true">
            <li className="post-offer" role="status" aria-label="جارٍ تحميل العروض…">
              <Skeleton style={{ width: '40%', height: 20 }} />
              <Skeleton style={{ width: '60%', height: 14, marginTop: 12 }} />
              <Skeleton style={{ width: 240, height: 36, marginTop: 20 }} />
            </li>
          </ul>
        ) : offers.data.items.length === 0 ? (
          <p className="post-details-state">
            {page > 1 ? 'لا توجد عروض في هذه الصفحة.'
              : isOpen && !post.data.isExpired ? 'لم تصل أي عروض بعد. ستظهر عروض المزودين هنا فور وصولها.'
              : post.data.isExpired ? 'انتهت صلاحية هذا الطلب ولم يعد يستقبل عروضاً.'
              : 'لا توجد عروض لهذا الطلب.'}
          </p>
        ) : (
          <>
            {isOpen && post.data.isExpired && <p className="post-details-note">انتهت صلاحية هذا الطلب ولا يمكن قبول عروض جديدة.</p>}
            <ul className="post-offer-list">
              {offers.data.items.map(offer => (
                <OfferCard key={offer.id} offer={offer} canDecide={canManage}
                  disabled={pending || post.isFetching || offers.isFetching}
                  onAccept={() => { if (confirmAccept(offer)) actions.submit({ offerId: offer.id, action: 'accept' }) }}
                  onDecline={() => actions.submit({ offerId: offer.id, action: 'decline' })} />
              ))}
            </ul>
            {totalPages > 1 && (
              <nav className="post-offer-pages" aria-label="صفحات العروض">
                <button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>السابق</button>
                <span>صفحة {page} من {totalPages}</span>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage(value => value + 1)}>التالي</button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>

    {history.length > 0 && (
      <section className="post-payments" aria-labelledby="post-payments-title">
        <h2 id="post-payments-title" className="landing-title">مدفوعات هذا الطلب :</h2>
        <ul>
          {history.map(payment => (
            <li key={payment.offerId}>
              <strong>{payment.amount}$</strong>
              <span>{paymentStatusLabels[payment.status]}{payment.settlementPending && ' · Settlement pending'}</span>
            </li>
          ))}
        </ul>
        <Link to="/client/payments">عرض سجل الدفع</Link>
      </section>
    )}
    {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls post={post.data} disabled={pending} /></Suspense>}
  </>
}
