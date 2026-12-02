import { Link } from 'react-router'
import { useOpenPosts } from './feed.queries'
import { useFeedExpiry } from './useFeedExpiry'
import { isOpenPost, type PublicPost } from './feed.types'
import type { FeedFilters } from './feedFilters.schema'
import { PostFilters } from './PostFilters'
import { ProviderQueryError } from '../components/ProviderQueryError'
import { PublicPostSummary } from './PublicPostSummary'

function PostCard({ post }: { post: PublicPost }) {
  return (
    <li>
      <article>
        <h2><Link to={`/provider/posts/${encodeURIComponent(post.id)}`}>{post.category.nameEn}</Link></h2>
        <PublicPostSummary post={post} />
      </article>
    </li>
  )
}

export function PostFeed({ filters, cursor, previousCursor, onPageChange, onChange, onReset }: {
  filters: FeedFilters
  cursor: string | null
  previousCursor: string | null | undefined
  onPageChange: (page: number, cursor: string | null) => void
  onChange: (filters: FeedFilters) => void
  onReset: () => void
}) {
  const query = useOpenPosts(filters, cursor)
  const now = useFeedExpiry(query.data?.items ?? [], query.refetch)
  const posts = query.data?.items.filter(post => isOpenPost(post, now)) ?? []
  const cursorPage = query.data && 'nextCursor' in query.data ? query.data : undefined
  const hasNext = cursorPage ? cursorPage.nextCursor !== null
    : query.data && 'total' in query.data && filters.page * filters.pageSize < query.data.total
  return (
    <>
      <PostFilters key={JSON.stringify(filters)} filters={filters} onApply={onChange} onReset={onReset} />
      {query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        : !query.data ? <p role="status">{query.isPaused ? 'Waiting for a connection.' : 'Loading open posts…'}</p>
        : <>
            {query.isFetching && <p role="status">Refreshing open posts…</p>}
            {posts.length ? <ul>{posts.map(post => <PostCard key={post.id} post={post} />)}</ul> : <p>No open posts on this page match your filters.</p>}
            <nav aria-label="Post pages">
              <button type="button" disabled={filters.page <= 1 || query.isFetching || Boolean(cursorPage && previousCursor === undefined)}
                onClick={() => onPageChange(filters.page - 1, previousCursor ?? null)}>Previous page</button>{' '}
              <span>Page {filters.page}</span>{' '}
              <button type="button" disabled={filters.page >= 1_000_000 || !hasNext || query.isFetching}
                onClick={() => onPageChange(filters.page + 1, cursorPage?.nextCursor ?? null)}>Next page</button>
              {(filters.page > 1 || cursor) && <>{' '}<button type="button" onClick={() => onPageChange(1, null)}>First page</button></>}
            </nav>
          </>}
    </>
  )
}
