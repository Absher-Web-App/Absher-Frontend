import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { mockOfferPostIds } from '../../../mocks/offers.mock.ts'
import type { createMockOfferScenario } from '../../../mocks/offers.mock.ts'
import { CancelAndReopenForm } from '../jobs/CancelAndReopenForm.tsx'
import { JobLifecyclePanel } from '../jobs/JobLifecyclePanel.tsx'
import { useCancelAndReopen } from '../jobs/jobs.cancel.mutations.ts'
import { jobDetailsOptions } from '../jobs/jobs.queries.ts'
import { getClientJobActions } from '../jobs/jobs.rules.ts'
import { paymentStatusLabels } from '../payments/payments.labels.ts'
import { paymentHistoryKey, usePaymentHistory } from '../payments/payments.queries.ts'
import { CompleteAndRateForm } from '../reviews/CompleteAndRateForm.tsx'
import { useCompleteAndRate } from '../reviews/reviews.mutations.ts'
import { useOfferActions } from './offers.mutations.ts'
import { postOffersKey, usePostOffers } from './offers.queries.ts'
import { offerSortKeys } from './offers.types.ts'
import type { OfferSort, PostOffersParams } from './offers.types.ts'

const pageSize = 2
const sortLabels: Record<OfferSort, string> = {
  offered_price: 'Lowest price',
  avg_rating: 'Highest rating',
  completed_jobs_count: 'Most completed jobs',
}
export default function OffersDemo({ scenario }: { scenario: ReturnType<typeof createMockOfferScenario> }) {
  const queryClient = useQueryClient()
  const [request, setRequest] = useState<Omit<PostOffersParams, 'pageSize'>>({
    postId: mockOfferPostIds.withOffers,
    page: 1,
  })
  const { postId, page, sort } = request
  const postKey = ['client', 'post', postId] as const
  const offers = usePostOffers({ ...request, pageSize }, scenario.fetchOffers)
  const postOptions = jobDetailsOptions(postKey, postId, scenario.fetchPost)
  const post = useQuery(postOptions)
  const payments = usePaymentHistory(scenario.fetchPayments)
  const actions = useOfferActions(postId, scenario.submit, [postKey, ['client', 'posts'], paymentHistoryKey])
  const relatedJobKeys = [postOffersKey(postId), ['client', 'posts'], paymentHistoryKey]
  const cancellation = useCancelAndReopen(postOptions, scenario.cancelAndReopen, relatedJobKeys)
  const completion = useCompleteAndRate(postOptions, scenario.completeAndRate, relatedJobKeys)
  const isUpdatingJob = cancellation.isPending || completion.isPending
  const data = offers.data
  const payment = payments.data?.find((payment) => payment.postId === postId)
  const refreshingSettlement = isUpdatingJob && (
    post.data?.status === 'open' || post.data?.status === 'cancelled' || post.data?.status === 'completed'
  )
  const canManageOffers = post.data && getClientJobActions(post.data).includes('manageOffers')
    && !post.isError && !offers.isError

  async function confirmSettlement() {
    scenario.confirmSettlement(postId)
    await queryClient.invalidateQueries({ queryKey: paymentHistoryKey })
  }

  return (
    <main>
      <h1>Post offers demo</h1>
      <label>
        Mock scenario{' '}
        <select
          value={postId}
          disabled={actions.isSubmitting || isUpdatingJob}
          onChange={(event) => {
            const postId = event.target.value
            actions.reset()
            cancellation.reset()
            completion.reset()
            setRequest((current) => ({ ...current, postId, page: 1 }))
          }}
        >
          <option value={mockOfferPostIds.withOffers}>Post with offers</option>
          <option value={mockOfferPostIds.empty}>Post without offers</option>
          <option value={mockOfferPostIds.error}>Request error</option>
          <option value={mockOfferPostIds.expired}>Expired post with offers</option>
          <option value={mockOfferPostIds.assignedExpired}>Assigned job with expired ASAP post</option>
          <option value={mockOfferPostIds.onTheWay}>Provider on the way</option>
          <option value={mockOfferPostIds.cancellationConflict}>Provider starts during cancellation</option>
          <option value={mockOfferPostIds.inProgress}>Work in progress</option>
          <option value={mockOfferPostIds.completed}>Completed job</option>
          <option value={mockOfferPostIds.cancelled}>Cancelled post</option>
        </select>
      </label>
      {' '}
      <label>
        Sort offers{' '}
        <select
          value={sort ?? ''}
          onChange={(event) => {
            const sort = offerSortKeys.find((key) => key === event.target.value)
            setRequest((current) => ({ ...current, sort, page: 1 }))
          }}
        >
          <option value="">Default order</option>
          {offerSortKeys.map((key) => (
            <option key={key} value={key}>{sortLabels[key]}</option>
          ))}
        </select>
      </label>

      {post.data && !post.isError && postId !== mockOfferPostIds.error && (
        <JobLifecyclePanel
          post={post.data}
          cancelAndReopenForm={
            <CancelAndReopenForm
              key={postId}
              post={post.data}
              isPending={isUpdatingJob || actions.isSubmitting}
              onSubmit={cancellation.submit}
            />
          }
          completeAndRateForm={
            <CompleteAndRateForm
              key={postId}
              post={post.data}
              isPending={isUpdatingJob || actions.isSubmitting}
              onSubmit={completion.submit}
            />
          }
        />
      )}
      {cancellation.error && <p role="alert">{cancellation.error.message}</p>}
      {completion.isPending && <p role="status">Completing the job…</p>}
      {completion.error && <p role="alert">{completion.error.message}</p>}
      {completion.rating && <p role="status">Public rating submitted · {completion.rating} / 5</p>}
      {payment?.settlementPending ? (
        <>
          <p role="status">Settlement pending</p>
          <button type="button" disabled={payments.isFetching} onClick={() => void confirmSettlement()}>
            Confirm mock settlement
          </button>
        </>
      ) : payment && !refreshingSettlement && (
        <p>Simulated payment {payment.amount} · {paymentStatusLabels[payment.status]}</p>
      )}
      {actions.isSubmitting && <p role="status">Saving offer decision…</p>}
      {actions.error && <p role="alert">{actions.error.message}</p>}
      {offers.isPending && <p role="status">Loading offers…</p>}
      {offers.isError && (
        <>
          <p role="alert">{offers.error.message}</p>
          <button
            type="button"
            disabled={offers.isFetching}
            onClick={() => void offers.refetch()}
          >
            {offers.isFetching ? 'Retrying…' : 'Retry'}
          </button>
        </>
      )}
      {data?.items.length === 0 && <p>No offers yet.</p>}
      {data && data.items.length > 0 && (
        <>
          <ul>
            {data.items.map(({ id, offeredPrice, provider, status }) => (
              <li key={id}>
                <a href={`/client/providers/${encodeURIComponent(provider.id)}`}>
                  {provider.displayName}
                </a>
                {' · '}Price {offeredPrice} · Rating{' '}
                {provider.avgRating ?? 'Unrated'} · {provider.completedJobsCount} completed jobs
                {' · '}{status}
                {status === 'pending' && canManageOffers && (
                  <>
                    {' '}
                    <button
                      type="button"
                      aria-label={`Accept ${provider.displayName}'s offer`}
                      disabled={actions.isSubmitting || post.isFetching || offers.isFetching}
                      onClick={() => {
                        if (window.confirm(`Accept ${provider.displayName}'s offer for ${offeredPrice}? The mock server will place that amount on hold.`)) {
                          actions.submit({ offerId: id, action: 'accept' })
                        }
                      }}
                    >
                      Accept
                    </button>{' '}
                    <button
                      type="button"
                      aria-label={`Decline ${provider.displayName}'s offer`}
                      disabled={actions.isSubmitting || post.isFetching || offers.isFetching}
                      onClick={() => actions.submit({ offerId: id, action: 'decline' })}
                    >
                      Decline
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
          <p>Page {data.page} of {Math.ceil(data.total / data.pageSize)}</p>
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setRequest((current) => ({ ...current, page: current.page - 1 }))}
          >
            Previous
          </button>{' '}
          <button
            type="button"
            disabled={page * data.pageSize >= data.total}
            onClick={() => setRequest((current) => ({ ...current, page: current.page + 1 }))}
          >
            Next
          </button>
        </>
      )}
    </main>
  )
}
