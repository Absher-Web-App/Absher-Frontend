import { useState, type FormEvent } from 'react'
import { useCategories } from '../../categories/categories.queries'
import { changedFeedFilters, type FeedFilters } from './feedFilters.schema'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { MAX_FEED_LIMIT, usesMockFeed } from './feed.api'

export function PostFilters({ filters, onApply, onReset }: {
  filters: FeedFilters; onApply: (filters: FeedFilters) => void; onReset: () => void
}) {
  const categories = useCategories()
  const cooldown = useRetryAfter(categories.error)
  const [error, setError] = useState('')
  const [categoryId, setCategoryId] = useState(filters.categoryId ?? '')
  const selectedMissing = filters.categoryId && !categories.data?.some(item => item.id === filters.categoryId)
  const maxPageSize = usesMockFeed ? 100 : MAX_FEED_LIMIT

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const read = (key: string) => String(values.get(key) ?? '').trim() || undefined
    try {
      const next = changedFeedFilters({
        categoryId: categories.isError || !categories.data ? filters.categoryId : read('categoryId'),
        city: read('city'), area: read('area'), timingType: read('timingType'),
        maxPrice: read('maxPrice'), pageSize: read('pageSize'),
      })
      setError('')
      onApply(next)
    } catch { setError(`Review the filters. Use a positive maximum price with at most two decimal places and a page size from 1 to ${maxPageSize}.`) }
  }

  return (
    <form onSubmit={submit} aria-label="Filter open posts">
      <fieldset>
        <legend>Filter posts</legend>
        <p><label htmlFor="feed-category">Category</label>{' '}
          <select id="feed-category" name="categoryId" value={categoryId} onChange={event => setCategoryId(event.target.value)} disabled={!categories.data || categories.isError}>
            <option value="">All categories</option>
            {selectedMissing && <option value={filters.categoryId}>Selected category unavailable</option>}
            {categories.data?.map(category => <option key={category.id} value={category.id}>{category.nameEn}</option>)}
          </select>
        </p>
        {categories.isError ? <p role="alert">Could not load categories.{' '}
          <button type="button" disabled={categories.isFetching || cooldown.blocked} onClick={() => { if (!cooldown.blocked) void categories.refetch() }}>Retry categories</button>
          {cooldown.blocked && <> Try again in {cooldown.seconds} seconds.</>}</p>
          : !categories.data ? <p role="status">{categories.isPaused ? 'Waiting for a connection to load categories.' : 'Loading categories…'}</p>
          : categories.data.length === 0 && <p>No categories available.</p>}
        <p><label htmlFor="feed-city">City</label>{' '}<input id="feed-city" name="city" defaultValue={filters.city} /></p>
        {usesMockFeed && <p><label htmlFor="feed-area">Area</label>{' '}<input id="feed-area" name="area" defaultValue={filters.area} /></p>}
        <p><label htmlFor="feed-timing">Timing</label>{' '}
          <select id="feed-timing" name="timingType" defaultValue={filters.timingType ?? ''}>
            <option value="">Any timing</option><option value="asap">ASAP</option><option value="scheduled">Scheduled</option>
          </select></p>
        <p><label htmlFor="feed-price">Maximum post budget</label>{' '}
          <input id="feed-price" name="maxPrice" inputMode="decimal" defaultValue={filters.maxPrice} /></p>
        <p><label htmlFor="feed-page-size">Posts per page</label>{' '}
          <input id="feed-page-size" name="pageSize" type="number" min={1} max={maxPageSize} step={1} required defaultValue={Math.min(filters.pageSize, maxPageSize)} /></p>
        <button type="submit">Apply filters</button>{' '}<button type="reset" onClick={() => { setCategoryId(''); setError(''); onReset() }}>Clear filters</button>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
