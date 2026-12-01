import type { PublicPost } from './feed.types'

export function PublicPostSummary({ post }: { post: PublicPost }) {
  const date = post.timingType === 'asap' ? post.expiresAt : post.scheduledAt
  return (
    <>
      <p>{post.description}</p>
      <p>{post.city} · {post.area}</p>
      <p>Maximum price: {post.maxPrice}</p>
      <p>{post.timingType === 'asap' ? 'ASAP — offer expiry' : 'Scheduled'}{' '}
        {date && <time dateTime={date}>{new Date(date).toLocaleString('en-GB', { timeZone: 'UTC', timeZoneName: 'short' })}</time>}</p>
      <p>{post.offersCount} {post.offersCount === 1 ? 'offer' : 'offers'}</p>
    </>
  )
}
