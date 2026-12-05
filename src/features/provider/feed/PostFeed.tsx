import { useMemo } from 'react'
import { useCategories } from '../../categories/categories.queries'
import { categoryDisplayName } from '../../categories/useCategoryName'
import { useLang } from '../../../shared/i18n/i18n'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { Skeleton, SkeletonStatus } from '../../../shared/ui/Skeleton'
import { ProviderQueryError } from '../components/ProviderQueryError'
import { FeedCard } from './FeedCard'
import { useOpenPosts } from './feed.queries'
import { isOpenPost } from './feed.types'
import { changedFeedFilters, type FeedFilters } from './feedFilters.schema'
import { PostFilters } from './PostFilters'
import { useFeedExpiry } from './useFeedExpiry'

function FeedSkeleton() {
  const { tr } = useLang()
  return (
    <>
      <SkeletonStatus label={tr('جارٍ تحميل الطلبات المفتوحة…', 'Loading open requests…')} />
      <ul className="client-request-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className="client-request">
            <div className="client-request-head">
              <Skeleton style={{ width: '45%', height: 22 }} />
              <Skeleton style={{ width: 110, height: 22, borderRadius: 999 }} />
            </div>
            <Skeleton style={{ width: '90%', height: 14, marginTop: 18 }} />
            <Skeleton style={{ width: '70%', height: 14, marginTop: 10 }} />
            <Skeleton style={{ width: '100%', height: 42, marginTop: 28 }} />
          </li>
        ))}
      </ul>
    </>
  )
}

/** The provider's open-posts feed (US-05): category chips, advanced filters, cards and pages. */
export function PostFeed({ filters, cursor, previousCursor, onPageChange, onChange, onReset }: {
  filters: FeedFilters
  cursor: string | null
  previousCursor: string | null | undefined
  onPageChange: (page: number, cursor: string | null) => void
  onChange: (filters: FeedFilters) => void
  onReset: () => void
}) {
  const { lang, tr } = useLang()
  const query = useOpenPosts(filters, cursor)
  const categories = useCategories()
  const cooldown = useRetryAfter(categories.error)
  const now = useFeedExpiry(query.data?.items ?? [], query.refetch)
  const posts = query.data?.items.filter(post => isOpenPost(post, now)) ?? []
  const names = useMemo(
    () => new Map(categories.data?.map(category => [category.id, categoryDisplayName(category, lang)])),
    [categories.data, lang],
  )
  const selectedMissing = Boolean(filters.categoryId && categories.data && !names.has(filters.categoryId))
  const chooseCategory = (categoryId?: string) => onChange(changedFeedFilters({ ...filters, categoryId }))
  const cursorPage = query.data && 'nextCursor' in query.data ? query.data : undefined
  const hasNext = Boolean(cursorPage ? cursorPage.nextCursor !== null
    : query.data && 'total' in query.data && filters.page * filters.pageSize < query.data.total)
  const lastPage = filters.page >= 1_000_000 || !hasNext

  return (
    <>
      <div className="client-filters" role="group" aria-label={tr('تصفية حسب الخدمة', 'Filter by service')}>
        <button type="button" aria-pressed={!filters.categoryId} onClick={() => chooseCategory(undefined)}>{tr('الكل', 'All')}</button>
        {categories.data?.map(category => (
          <button key={category.id} type="button" aria-pressed={filters.categoryId === category.id} onClick={() => chooseCategory(category.id)}>
            {categoryDisplayName(category, lang)}
          </button>
        ))}
        {selectedMissing && <button type="button" aria-pressed="true" disabled>{tr('خدمة غير متاحة', 'Unavailable service')}</button>}
        {!categories.data && !categories.isError && Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} style={{ width: 96, height: 30, borderRadius: 999 }} />
        ))}
      </div>
      {categories.isError && (
        <p className="alert alert--error" role="alert">
          {tr('تعذّر تحميل الخدمات.', 'Could not load services.')}{' '}
          <button type="button" disabled={categories.isFetching || cooldown.blocked} onClick={() => { if (!cooldown.blocked) void categories.refetch() }}>
            {tr('إعادة المحاولة', 'Try again')}
          </button>
          {cooldown.blocked && <> {tr(`حاول مجدداً بعد ${cooldown.seconds} ثانية.`, `Try again in ${cooldown.seconds} seconds.`)}</>}
        </p>
      )}

      <PostFilters key={JSON.stringify(filters)} filters={filters} onApply={onChange} onReset={onReset} />

      {query.isError ? (
        <div className="client-requests-state">
          <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        </div>
      ) : !query.data && query.isPaused ? (
        <p className="client-requests-state" role="status">{tr('بانتظار الاتصال لتحميل الطلبات…', 'Waiting for a connection to load requests…')}</p>
      ) : !query.data ? (
        <FeedSkeleton />
      ) : (
        <>
          {query.isFetching && <SkeletonStatus label={tr('جارٍ تحديث الطلبات…', 'Updating requests…')} />}
          {posts.length ? (
            <ul className="client-request-grid" aria-busy={query.isFetching || undefined}>
              {posts.map(post => (
                <FeedCard key={post.id} post={post} now={now} title={names.get(post.category.id) ?? post.category.nameEn} />
              ))}
            </ul>
          ) : (
            <div className="client-requests-state">
              <p>{tr('لا توجد طلبات مفتوحة تطابق اختيارك في هذه الصفحة.', 'No open requests match your choice on this page.')}</p>
              <button type="button" className="landing-button landing-button-navy" onClick={onReset}>{tr('عرض كل الطلبات', 'Show all requests')}</button>
            </div>
          )}

          {(filters.page > 1 || cursor || !lastPage) && (
            <nav className="feed-pagination" aria-label={tr('صفحات الطلبات', 'Request pages')}>
              <button type="button" className="landing-button feed-button-ghost"
                disabled={filters.page <= 1 || query.isFetching || Boolean(cursorPage && previousCursor === undefined)}
                onClick={() => onPageChange(filters.page - 1, previousCursor ?? null)}>{tr('السابق', 'Previous')}</button>
              <span>{tr('صفحة', 'Page')} {filters.page}</span>
              <button type="button" className="landing-button feed-button-ghost" disabled={lastPage || query.isFetching}
                onClick={() => onPageChange(filters.page + 1, cursorPage?.nextCursor ?? null)}>{tr('التالي', 'Next')}</button>
              {(filters.page > 1 || cursor) && (
                <button type="button" className="landing-button feed-button-ghost" onClick={() => onPageChange(1, null)}>{tr('الأولى', 'First')}</button>
              )}
            </nav>
          )}
        </>
      )}
    </>
  )
}
