import { useLocation, useSearchParams } from 'react-router'
import { feedSearchParams, parseFeedSearch } from '../../features/provider/feed/feedFilters.schema'
import { PostFeed } from '../../features/provider/feed/PostFeed'
import { usesMockFeed } from '../../features/provider/feed/feed.api'

export function PostFeedPage() {
  const [search, setSearch] = useSearchParams()
  const { state } = useLocation()
  const parsed = parseFeedSearch(search)
  const cursor = usesMockFeed ? null : search.get('cursor') || null
  const previousCursors: (string | null)[] = state?.previousCursors ?? []
  const filters = parsed.success ? { ...parsed.data, page: usesMockFeed || cursor ? parsed.data.page : 1 } : null

  function changePage(page: number, nextCursor: string | null) {
    if (!filters) return
    const next = feedSearchParams({ ...filters, page })
    if (nextCursor) next.set('cursor', nextCursor)
    const trail = usesMockFeed || page === 1 ? [] : page > filters.page ? [...previousCursors, cursor] : previousCursors.slice(0, -1)
    setSearch(next, { state: { previousCursors: trail } })
  }
  return (
    <>
      <h1>Open posts</h1>
      {filters ? <PostFeed filters={filters} cursor={cursor} previousCursor={previousCursors.at(-1)} onPageChange={changePage}
        onChange={next => setSearch(feedSearchParams(next))} onReset={() => setSearch({})} />
        : <><p role="alert">The filter link is invalid or uses an unsupported sort order.</p>
            <button type="button" onClick={() => setSearch({})}>Reset filters</button></>}
    </>
  )
}
