import type { PublicPost } from '../feed/feed.types'
import { useProviderAccountId } from '../useProviderAccountId'
import { ProviderQueryError } from '../components/ProviderQueryError'
import { useOfferEligibility } from './submit-offer.mutations'
import { OfferForm } from './OfferForm'
import { ContentSkeleton } from '../../../shared/ui/Skeleton'

export function OfferSubmission({ post, now, refreshing, refreshPost }: {
  post: PublicPost; now: number; refreshing: boolean; refreshPost: () => Promise<{ isError: boolean }>
}) {
  const accountId = useProviderAccountId()
  const query = useOfferEligibility(accountId, post.id)
  if (query.isError) return <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
  if (!query.data) return query.isPaused ? <p className="alert alert--loading" role="status">Waiting for a connection.</p> : <ContentSkeleton label="Checking offer eligibility…" rows={1} />
  return <OfferForm key={accountId + ':' + post.id} accountId={accountId} post={post} eligibility={query.data} now={now}
    refreshing={refreshing || query.isFetching} checkStatus={async () => {
      const results = await Promise.all([query.refetch(), refreshPost()])
      return results.every(result => !result.isError)
    }} />
}
