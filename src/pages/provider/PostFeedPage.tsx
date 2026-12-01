import { useSearchParams } from 'react-router'
import { feedSearchParams, parseFeedSearch } from '../../features/provider/feed/feedFilters.schema'
import { PostFeed } from '../../features/provider/feed/PostFeed'

export function PostFeedPage() {
  const [search, setSearch] = useSearchParams()
  const parsed = parseFeedSearch(search)
  return (
    <>
      <h1>Open posts</h1>
      {parsed.success ? <PostFeed filters={parsed.data} onChange={filters => setSearch(feedSearchParams(filters))} onReset={() => setSearch({})} />
        : <><p role="alert">The filter link is invalid or uses an unsupported sort order.</p>
            <button type="button" onClick={() => setSearch({})}>Reset filters</button></>}
    </>
  )
}
