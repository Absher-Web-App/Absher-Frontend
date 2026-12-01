import { Link, useParams } from 'react-router'
import { canReadProviderPost, validPostId } from '../../features/provider/feed/postDetails.api'
import { usePublicPost } from '../../features/provider/feed/postDetails.queries'
import { PublicPostSummary } from '../../features/provider/feed/PublicPostSummary'
import { ProviderQueryError } from '../../features/provider/components/ProviderQueryError'
import { useFeedExpiry } from '../../features/provider/feed/useFeedExpiry'
import { isOpenPost } from '../../features/provider/feed/feed.types'
import { OfferSubmission } from '../../features/provider/offers/OfferSubmission'

export function PostDetailsPage() {
  const { postId = '' } = useParams()
  const query = usePublicPost(postId)
  const now = useFeedExpiry(query.data ? [query.data] : [], query.refetch)
  return (
    <>
      <h1>{query.data && !query.isError ? query.data.category.nameEn : 'Post details'}</h1>
      <p><Link to="/provider/posts">Back to open posts</Link></p>
      {!validPostId(postId) ? <p role="alert">This post is unavailable.</p>
        : !canReadProviderPost ? <p role="status">Post details are currently unavailable.</p>
        : query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        : !query.data ? <p role="status">{query.isPaused ? 'Waiting for a connection.' : 'Loading post details…'}</p>
        : <>
            {query.isFetching && <p role="status">Refreshing post…</p>}
            <PublicPostSummary post={query.data} />
            {!isOpenPost(query.data, now) && <p>This post is no longer accepting offers.</p>}
            <OfferSubmission post={query.data} now={now} refreshing={query.isFetching} refreshPost={query.refetch} />
          </>}
    </>
  )
}
