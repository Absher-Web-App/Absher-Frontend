import { useMemo } from 'react'
import { useCategories } from '../../categories/categories.queries'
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
  return (
    <>
      <SkeletonStatus label="جارٍ تحميل الطلبات المفتوحة…" />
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
  const query = useOpenPosts(filters, cursor)
  const categories = useCategories()
  const cooldown = useRetryAfter(categories.error)
  const now = useFeedExpiry(query.data?.items ?? [], query.refetch)
  const posts = query.data?.items.filter(post => isOpenPost(post, now)) ?? []
  const names = useMemo(
    () => new Map(categories.data?.map(category => [category.id, category.nameAr || category.nameEn])),
    [categories.data],
  )
  const selectedMissing = Boolean(filters.categoryId && categories.data && !names.has(filters.categoryId))
  const chooseCategory = (categoryId?: string) => onChange(changedFeedFilters({ ...filters, categoryId }))
  const cursorPage = query.data && 'nextCursor' in query.data ? query.data : undefined
  const hasNext = Boolean(cursorPage ? cursorPage.nextCursor !== null
    : query.data && 'total' in query.data && filters.page * filters.pageSize < query.data.total)
  const lastPage = filters.page >= 1_000_000 || !hasNext

  return (
    <>
      <div className="client-filters" role="group" aria-label="تصفية حسب الخدمة">
        <button type="button" aria-pressed={!filters.categoryId} onClick={() => chooseCategory(undefined)}>الكل</button>
        {categories.data?.map(category => (
          <button key={category.id} type="button" aria-pressed={filters.categoryId === category.id} onClick={() => chooseCategory(category.id)}>
            {category.nameAr || category.nameEn}
          </button>
        ))}
        {selectedMissing && <button type="button" aria-pressed="true" disabled>خدمة غير متاحة</button>}
        {!categories.data && !categories.isError && Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} style={{ width: 96, height: 30, borderRadius: 999 }} />
        ))}
      </div>
      {categories.isError && (
        <p className="alert alert--error" role="alert">
          تعذّر تحميل الخدمات.{' '}
          <button type="button" disabled={categories.isFetching || cooldown.blocked} onClick={() => { if (!cooldown.blocked) void categories.refetch() }}>
            إعادة المحاولة
          </button>
          {cooldown.blocked && <> حاول مجدداً بعد {cooldown.seconds} ثانية.</>}
        </p>
      )}

      <PostFilters key={JSON.stringify(filters)} filters={filters} onApply={onChange} onReset={onReset} />

      {query.isError ? (
        <div className="client-requests-state">
          <ProviderQueryError error={query.error} pending={query.isFetching} retry={() => void query.refetch()} />
        </div>
      ) : !query.data && query.isPaused ? (
        <p className="client-requests-state" role="status">بانتظار الاتصال لتحميل الطلبات…</p>
      ) : !query.data ? (
        <FeedSkeleton />
      ) : (
        <>
          {query.isFetching && <SkeletonStatus label="جارٍ تحديث الطلبات…" />}
          {posts.length ? (
            <ul className="client-request-grid" aria-busy={query.isFetching || undefined}>
              {posts.map(post => (
                <FeedCard key={post.id} post={post} now={now} title={names.get(post.category.id) ?? post.category.nameEn} />
              ))}
            </ul>
          ) : (
            <div className="client-requests-state">
              <p>لا توجد طلبات مفتوحة تطابق اختيارك في هذه الصفحة.</p>
              <button type="button" className="landing-button landing-button-navy" onClick={onReset}>عرض كل الطلبات</button>
            </div>
          )}

          {(filters.page > 1 || cursor || !lastPage) && (
            <nav className="feed-pagination" aria-label="صفحات الطلبات">
              <button type="button" className="landing-button feed-button-ghost"
                disabled={filters.page <= 1 || query.isFetching || Boolean(cursorPage && previousCursor === undefined)}
                onClick={() => onPageChange(filters.page - 1, previousCursor ?? null)}>السابق</button>
              <span>صفحة {filters.page}</span>
              <button type="button" className="landing-button feed-button-ghost" disabled={lastPage || query.isFetching}
                onClick={() => onPageChange(filters.page + 1, cursorPage?.nextCursor ?? null)}>التالي</button>
              {(filters.page > 1 || cursor) && (
                <button type="button" className="landing-button feed-button-ghost" onClick={() => onPageChange(1, null)}>الأولى</button>
              )}
            </nav>
          )}
        </>
      )}
    </>
  )
}
