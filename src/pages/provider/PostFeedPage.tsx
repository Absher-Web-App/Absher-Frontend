import { type CSSProperties } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import bannerImage from '../../assets/landing/services-banner.webp'
import { HeroStats } from '../../features/landing/components/HeroStats'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { ProviderHeader } from '../../features/provider/components/ProviderHeader'
import { feedSearchParams, parseFeedSearch } from '../../features/provider/feed/feedFilters.schema'
import { PostFeed } from '../../features/provider/feed/PostFeed'
import '../public/LandingPage.css'
import '../client/ClientHomePage.css'
import './PostFeedPage.css'
import { usesMockFeed } from '../../features/provider/feed/feed.api'
import { useLang } from '../../shared/i18n/i18n'

/**
 * Provider open-posts feed (US-05). Shares the client home's hero, chips and card styles.
 * Filters live in the URL, so links and the back button restore them.
 */
export function PostFeedPage() {
  const { tr } = useLang()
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
    <div className="landing client-home provider-feed" id="top">
      <ProviderHeader />

      <main>
        <section
          className="client-hero provider-feed-hero"
          style={{ '--client-hero-image': `url(${bannerImage})` } as CSSProperties}
          aria-labelledby="provider-feed-title"
        >
          <div className="landing-container client-hero-inner">
            <h1 id="provider-feed-title">{tr('الطلبات المفتوحة', 'Open requests')}</h1>
            <p>
              {tr('تصفح المهام المتاحة في مدينتك،', 'Browse the tasks available in your city,')}
              <br />
              {tr('وقدّم عروض أسعارك على الطلبات المناسبة لوقتك وميزانيتك', 'and offer your prices on requests that fit your time and budget')}
            </p>
            <Link className="landing-button provider-feed-cta" to="/provider/offers">
              {tr('تابع عروضي', 'Track my offers')}
              <span aria-hidden="true" className="flip-ltr" style={{ display: 'inline-block' }}>←</span>
            </Link>
            <HeroStats />
          </div>
        </section>

        <section className="landing-container client-requests" aria-labelledby="provider-feed-list-title">
          <h2 id="provider-feed-list-title" className="landing-title">{tr('جميع الطلبات المفتوحة', 'All open requests')}</h2>
          {filters ? (
            <PostFeed
              filters={filters}
              cursor={cursor}
              previousCursor={previousCursors.at(-1)}
              onPageChange={changePage}
              onChange={next => setSearch(feedSearchParams(next))}
              onReset={() => setSearch({})}
            />
          ) : (
            <div className="client-requests-state" role="alert">
              <p>{tr('رابط الفلاتر غير صالح أو يستخدم ترتيباً غير مدعوم.', 'This filter link is invalid or uses an unsupported sort order.')}</p>
              <button type="button" className="landing-button landing-button-navy" onClick={() => setSearch({})}>{tr('إعادة ضبط الفلاتر', 'Reset filters')}</button>
            </div>
          )}
        </section>
      </main>

      <LandingFooter />
    </div>
  )
}
