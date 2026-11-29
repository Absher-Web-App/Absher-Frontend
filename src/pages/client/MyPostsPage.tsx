import { lazy, Suspense, useRef, useState } from 'react'
import { appConfig } from '../../app/config'
import { Link } from 'react-router'
import { canCancelOpenPost } from '../../features/client/posts/posts.api'
import { useCancelOpenPost, useMyPosts } from '../../features/client/posts/posts.queries'
import type { OwnedPostSummary } from '../../features/client/posts/posts.types'
import { postStatusLabel } from '../../features/client/posts/postStatus'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { ApiError } from '../../shared/api/apiError'

const MockControls = import.meta.env.DEV ? lazy(() => import('../../mocks/MockControls')) : null

function PostRow({ post, now }: { post: OwnedPostSummary; now: number }) {
  const cancel = useCancelOpenPost()
  const [confirming, setConfirming] = useState(false)
  const submitting = useRef(false)
  const date = post.timingType === 'asap' ? post.expiresAt : post.scheduledAt
  const error = cancel.error
  const conflict = error instanceof ApiError && error.details.kind === 'http' && error.details.status === 409

  function confirmCancellation() {
    if (submitting.current || post.status !== 'open' || !canCancelOpenPost) return
    submitting.current = true
    cancel.mutate(post.id, {
      onSettled: () => {
        submitting.current = false
        setConfirming(false)
      },
    })
  }

  return (
    <li>
      <h2><Link to={'/client/posts/' + encodeURIComponent(post.id)}>{post.category.nameEn}</Link></h2>
      <p>{post.description.length > 180 ? post.description.slice(0, 180) + '…' : post.description}</p>
      <p>{postStatusLabel(post, now)} · {post.offersCount} {post.offersCount === 1 ? 'offer' : 'offers'}</p>
      <p>Maximum price {post.maxPrice.toLocaleString()}</p>
      <p>
        {post.timingType === 'asap' ? 'ASAP' : 'Scheduled'}
        {date && <>{post.timingType === 'asap' ? ' · Offer expiry ' : ' · '}<time dateTime={date}>{new Date(date).toLocaleString()}</time></>}
      </p>
      {post.status === 'open' && canCancelOpenPost && (
        confirming ? (
          <fieldset disabled={cancel.isPending}>
            <legend>Permanently cancel this post?</legend>
            <p>Pending offers will be rejected. This action is permanent.</p>
            <button type="button" onClick={() => setConfirming(false)}>Keep post</button>{' '}
            <button type="button" onClick={confirmCancellation}>
              {cancel.isPending ? 'Cancelling…' : 'Confirm cancellation'}
            </button>
          </fieldset>
        ) : (
          <button type="button" onClick={() => { cancel.reset(); setConfirming(true) }}>Cancel post</button>
        )
      )}
      {error && <p role="alert">{conflict ? 'The post has changed. Review its current status.' : 'Cancellation could not be confirmed.'}</p>}
    </li>
  )
}

export function MyPostsPage() {
  const { data, isError, isFetching, isPaused, refetch } = useMyPosts()
  const now = usePostExpiry(data ?? [], refetch)

  return (
    <>
      <h1>My Posts</h1>
      {MockControls && appConfig.useMockApi && <Suspense fallback={null}><MockControls /></Suspense>}
      {isError ? (
        <>
          <p role="alert">Could not load your posts.</p>
          <button type="button" disabled={isFetching} onClick={() => { void refetch() }}>Try again</button>
        </>
      ) : !data ? (
        <p role="status">{isPaused ? 'Waiting for a connection to load your posts.' : 'Loading your posts…'}</p>
      ) : data.length === 0 ? (
        <p>You have no posts yet. <Link to="/client/posts/new">Create a post</Link></p>
      ) : (
        <>
          <ul>{data.map(post => <PostRow key={post.id} post={post} now={now} />)}</ul>
          {!canCancelOpenPost && data.some(post => post.status === 'open') &&
            <p>Permanent cancellation is currently unavailable.</p>}
        </>
      )}
    </>
  )
}
