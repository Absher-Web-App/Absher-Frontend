import { Link, useLocation, useParams } from 'react-router'
import { PostLifecycleSlot } from '../../features/client/posts/PostLifecycleSlot'
import { ChatPostLink } from '../../features/chat/components/ChatLinks'
import { usePostDetails } from '../../features/client/posts/posts.queries'
import { postStatusLabel } from '../../features/client/posts/postStatus'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { ApiError } from '../../shared/api/apiError'

export function PostDetailsPage() {
  const { postId } = useParams()
  const { state } = useLocation()
  const { data: post, error, isPending, isPaused, isFetching, refetch } = usePostDetails(postId)
  const now = usePostExpiry(post ? [post] : [], refetch)

  if (isPending) {
    return <p role="status">{isPaused ? 'Waiting for a connection…' : 'Loading post…'}</p>
  }

  if (error || !post) {
    const unavailable = error instanceof ApiError && error.details.kind === 'http' &&
      (error.details.status === 403 || error.details.status === 404)
    return (
      <>
        <h1>Post Details</h1>
        <p role="alert">{unavailable ? 'This post is unavailable.' : 'Could not load this post.'}</p>
        {!unavailable && <button disabled={isFetching} onClick={() => { void refetch() }}>Try again</button>}
        <p><Link to="/client/posts">Back to My Posts</Link></p>
      </>
    )
  }

  const when = post.timingType === 'asap' ? post.expiresAt : post.scheduledAt

  return (
    <>
      <h1>Post Details</h1>
      {state?.published === true && <p role="status">Post published.</p>}
      <h2>{post.category.nameEn}</h2>
      <p>{post.description}</p>
      <dl>
        <dt>Post ID</dt><dd>{post.id}</dd>
        <dt>Status</dt><dd>{postStatusLabel(post, now)}</dd>
        <dt>Offers</dt><dd>{post.offersCount}</dd>
        <dt>Maximum price</dt><dd>{post.maxPrice}</dd>
        <dt>Timing</dt><dd>{post.timingType === 'asap' ? 'ASAP' : 'Scheduled'}</dd>
        {when && <>
          <dt>{post.timingType === 'asap' ? 'Offer expiry' : 'Scheduled time'}</dt>
          <dd><time dateTime={when}>{new Date(when).toLocaleString()}</time></dd>
        </>}
        <dt>City</dt><dd>{post.city}</dd>
        <dt>Area</dt><dd>{post.area}</dd>
        {post.exactAddress && <><dt>Exact address</dt><dd>{post.exactAddress}</dd></>}
        {post.latitude !== null && post.longitude !== null && <>
          <dt>Coordinates</dt><dd>{post.latitude}, {post.longitude}</dd>
        </>}
      </dl>
      <PostLifecycleSlot postId={post.id} />
      {post.status !== 'open' && <ChatPostLink postId={post.id} />}
      <p><Link to="/client/posts">Back to My Posts</Link></p>
    </>
  )
}
