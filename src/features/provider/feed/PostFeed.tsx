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

export function PostFeed({ filters, onChange, onReset }: {
  filters: FeedFilters; onChange: (filters: FeedFilters) => void; onReset: () => void
}) {
  const query = useOpenPosts(filters)
  const now = useFeedExpiry(query.data?.items ?? [], query.refetch)
  const posts = query.data?.items.filter(post => isOpenPost(post, now)) ?? []
  return (
    <>
      <PostFilters key={JSON.stringify(filters)} filters={filters} onApply={onChange} onReset={onReset} />
      {query.isError ? <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        : !query.data ? <p role="status">{query.isPaused ? 'Waiting for a connection.' : 'Loading open posts…'}</p>
        : <>
            {query.isFetching && <p role="status">Refreshing open posts…</p>}
            {posts.length ? <ul>{posts.map(post => <PostCard key={post.id} post={post} />)}</ul> : <p>No open posts on this page match your filters.</p>}
            <nav aria-label="Post pages">
              <button type="button" disabled={filters.page <= 1 || query.isFetching} onClick={() => onChange({ ...filters, page: filters.page - 1 })}>Previous page</button>{' '}
              <span>Page {filters.page}</span>{' '}
              <button type="button" disabled={filters.page >= 1_000_000 || filters.page * filters.pageSize >= query.data.total || query.isFetching}
                onClick={() => onChange({ ...filters, page: filters.page + 1 })}>Next page</button>
              {filters.page > 1 && <>{' '}<button type="button" onClick={() => onChange({ ...filters, page: 1 })}>First page</button></>}
            </nav>
          </>}
    </>
  )
}
