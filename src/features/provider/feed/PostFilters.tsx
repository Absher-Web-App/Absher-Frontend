import { useState, type FormEvent } from 'react'
import { useLang } from '../../../shared/i18n/i18n'
import { changedFeedFilters, type FeedFilters } from './feedFilters.schema'
import { MAX_FEED_LIMIT, usesMockFeed } from './feed.api'

/**
 * City, area, timing, budget and page size (US-05). The category is chosen with the chips
 * above it, so it is carried over unchanged. Starts open when any of these filters is set.
 */
export function PostFilters({ filters, onApply, onReset }: {
  filters: FeedFilters; onApply: (filters: FeedFilters) => void; onReset: () => void
}) {
  const { tr } = useLang()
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
      setError(tr(
        `راجع الفلاتر: أدخل سعراً أقصى موجباً بخانتين عشريتين على الأكثر، وعدد طلبات في الصفحة من 1 إلى ${maxPageSize}.`,
        `Check the filters: enter a positive maximum price with up to two decimal places, and 1 to ${maxPageSize} requests per page.`,
      ))
    }
  }

  return (
    <details className="feed-filters" open={active || undefined}>
      <summary>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        {tr('تصفية متقدمة', 'Advanced filters')}
        {active && <span className="feed-filters-dot" role="img" aria-label={tr('فلاتر مفعّلة', 'Filters active')} />}
      </summary>
      <form onSubmit={submit} aria-label={tr('تصفية الطلبات المفتوحة', 'Filter open requests')} noValidate>
        <div className="feed-filters-grid">
          <label htmlFor="feed-city">{tr('المدينة', 'City')}
            <input id="feed-city" name="city" defaultValue={filters.city} placeholder={tr('مثال: دمشق', 'e.g. Damascus')} />
          </label>
          {usesMockFeed && (
            <label htmlFor="feed-area">{tr('المنطقة', 'Area')}
              <input id="feed-area" name="area" defaultValue={filters.area} placeholder={tr('مثال: المزة', 'e.g. Mezzeh')} />
            </label>
          )}
          <label htmlFor="feed-timing">{tr('التوقيت', 'Timing')}
            <select id="feed-timing" name="timingType" defaultValue={filters.timingType ?? ''}>
              <option value="">{tr('أي توقيت', 'Any time')}</option>
              <option value="asap">{tr('فوري', 'ASAP')}</option>
              <option value="scheduled">{tr('مجدول', 'Scheduled')}</option>
            </select>
          </label>
          <label htmlFor="feed-price">{tr('الحد الأقصى للسعر ($)', 'Maximum price ($)')}
            <input id="feed-price" name="maxPrice" inputMode="decimal" defaultValue={filters.maxPrice} />
          </label>
          <label htmlFor="feed-page-size">{tr('طلبات في الصفحة', 'Requests per page')}
            <input id="feed-page-size" name="pageSize" type="number" min={1} max={maxPageSize} step={1} required defaultValue={Math.min(filters.pageSize, maxPageSize)} />
          </label>
        </div>
        {error && <p className="alert alert--error" role="alert">{error}</p>}
        <div className="feed-filters-actions">
          <button type="submit" className="landing-button landing-button-navy">{tr('تطبيق الفلاتر', 'Apply filters')}</button>
          <button type="reset" className="landing-button feed-button-ghost" onClick={() => { setError(''); onReset() }}>{tr('مسح الفلاتر', 'Clear filters')}</button>
        </div>
      </form>
    </details>
  )
}
