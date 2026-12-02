import { useState, type FormEvent } from 'react'
import { changedFeedFilters, type FeedFilters } from './feedFilters.schema'
import { MAX_FEED_LIMIT, usesMockFeed } from './feed.api'

/**
 * City, area, timing, budget and page size (US-05). The category is chosen with the chips
 * above it, so it is carried over unchanged. Starts open when any of these filters is set.
 */
export function PostFilters({ filters, onApply, onReset }: {
  filters: FeedFilters; onApply: (filters: FeedFilters) => void; onReset: () => void
}) {
  const [error, setError] = useState('')
  const active = Boolean(filters.city || filters.area || filters.timingType || filters.maxPrice)
  const maxPageSize = usesMockFeed ? 100 : MAX_FEED_LIMIT

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const read = (key: string) => String(values.get(key) ?? '').trim() || undefined
    try {
      const next = changedFeedFilters({
        categoryId: filters.categoryId,
        city: read('city'), area: read('area'), timingType: read('timingType'),
        maxPrice: read('maxPrice'), pageSize: read('pageSize'),
      })
      setError('')
      onApply(next)
    } catch {
      setError(`راجع الفلاتر: أدخل سعراً أقصى موجباً بخانتين عشريتين على الأكثر، وعدد طلبات في الصفحة من 1 إلى ${maxPageSize}.`)
    }
  }

  return (
    <details className="feed-filters" open={active || undefined}>
      <summary>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        تصفية متقدمة
        {active && <span className="feed-filters-dot" role="img" aria-label="فلاتر مفعّلة" />}
      </summary>
      <form onSubmit={submit} aria-label="تصفية الطلبات المفتوحة" noValidate>
        <div className="feed-filters-grid">
          <label htmlFor="feed-city">المدينة
            <input id="feed-city" name="city" defaultValue={filters.city} placeholder="مثال: دمشق" />
          </label>
          {usesMockFeed && (
            <label htmlFor="feed-area">المنطقة
              <input id="feed-area" name="area" defaultValue={filters.area} placeholder="مثال: المزة" />
            </label>
          )}
          <label htmlFor="feed-timing">التوقيت
            <select id="feed-timing" name="timingType" defaultValue={filters.timingType ?? ''}>
              <option value="">أي توقيت</option>
              <option value="asap">فوري</option>
              <option value="scheduled">مجدول</option>
            </select>
          </label>
          <label htmlFor="feed-price">الحد الأقصى للسعر ($)
            <input id="feed-price" name="maxPrice" inputMode="decimal" defaultValue={filters.maxPrice} />
          </label>
          <label htmlFor="feed-page-size">طلبات في الصفحة
            <input id="feed-page-size" name="pageSize" type="number" min={1} max={maxPageSize} step={1} required defaultValue={Math.min(filters.pageSize, maxPageSize)} />
          </label>
        </div>
        {error && <p className="feed-filters-error" role="alert">{error}</p>}
        <div className="feed-filters-actions">
          <button type="submit" className="landing-button landing-button-navy">تطبيق الفلاتر</button>
          <button type="reset" className="landing-button feed-button-ghost" onClick={() => { setError(''); onReset() }}>مسح الفلاتر</button>
        </div>
      </form>
    </details>
  )
}
