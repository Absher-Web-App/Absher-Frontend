import { useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import heroImage from '../../assets/client/requests-hero.webp'
import { useCategories } from '../../features/categories/categories.queries'
import { ClientHeader } from '../../features/client/home/ClientHeader'
import { RequestCard } from '../../features/client/home/RequestCard'
import { matchesFilter, requestFilters, type RequestFilter } from '../../features/client/home/requestFilters'
import { useMyPosts } from '../../features/client/posts/posts.queries'
import { usePostExpiry } from '../../features/client/posts/usePostExpiry'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { HeroStats } from '../../features/landing/components/HeroStats'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { useLang, type Text } from '../../shared/i18n/i18n'
import { Skeleton, SkeletonStatus } from '../../shared/ui/Skeleton'
import '../public/LandingPage.css'
import './ClientHomePage.css'

const emptyMessages: Record<RequestFilter, Text> = {
  all: { ar: 'لا توجد لديك طلبات بعد.', en: "You don't have any requests yet." },
  active: { ar: 'لا توجد طلبات قيد التنفيذ.', en: 'No requests in progress.' },
  completed: { ar: 'لا توجد طلبات مكتملة.', en: 'No completed requests.' },
  waiting: { ar: 'لا توجد طلبات بانتظار المزودين.', en: 'No requests awaiting providers.' },
  cancelled: { ar: 'لا توجد طلبات ملغية.', en: 'No cancelled requests.' },
}

export function ClientHomePage() {
  const { lang, tr, t } = useLang()
  const { data, isError, isFetchNextPageError, isFetching, isFetchingNextPage, isPaused, hasNextPage, fetchNextPage, refetch } = useMyPosts()
  const posts = useMemo(
    () => [...new Map(data?.pages.flatMap(page => page.items.map(post => [post.id, post] as const))).values()],
    [data],
  )
  const categories = useCategories()
  const now = usePostExpiry(posts, refetch)
  const [filter, setFilter] = useState<RequestFilter>('all')

  const categoryNames = useMemo(
    () => new Map(categories.data?.map(category => [category.id, lang === 'en' ? category.nameEn : category.nameAr || category.nameEn])),
    [categories.data, lang],
  )
  const visible = posts.filter(post => matchesFilter(post, filter, now))

  return (
    <div className="landing client-home" id="top">
      <ClientHeader />

      <main>
        <section className="client-hero" style={{ '--client-hero-image': `url(${heroImage})` } as CSSProperties} aria-labelledby="client-hero-title">
          <div className="landing-container client-hero-inner">
            <h1 id="client-hero-title">{tr('طلباتي', 'My requests')}</h1>
            <p>{tr('تابع جميع طلباتك وعروض المزودين.', 'Track all your requests and provider offers.')}</p>
            <Link className="landing-button landing-button-green landing-button-lg client-hero-cta" to="/client/posts/new">
              {tr('اطلب خدمة جديدة', 'Request a new service')}
              <ArrowIcon />
            </Link>
            <HeroStats />
          </div>
        </section>

        <section className="landing-container client-requests" aria-labelledby="client-requests-title">
          <h2 id="client-requests-title" className="landing-title">{tr('جميع طلباتك :', 'All your requests:')}</h2>

          <div className="client-filters" role="group" aria-label={tr('تصفية الطلبات', 'Filter requests')}>
            {requestFilters.map(item => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {t(item.label)}
              </button>
            ))}
          </div>

          {isError && !isFetchNextPageError ? (
            <div className="client-requests-state" role="alert">
              <p>{tr('تعذّر تحميل طلباتك.', "Couldn't load your requests.")}</p>
              <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>
                {tr('إعادة المحاولة', 'Try again')}
              </button>
            </div>
          ) : !data && isPaused ? (
            <p className="client-requests-state" role="status">{tr('بانتظار الاتصال لتحميل طلباتك…', 'Waiting for a connection to load your requests…')}</p>
          ) : !data ? (
            <>
              <SkeletonStatus label={tr('جارٍ تحميل طلباتك…', 'Loading your requests…')} />
              <ul className="client-request-grid" aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => (
                  <li key={index} className="client-request client-request-skeleton">
                    <div className="client-request-head">
                      <Skeleton style={{ width: '45%', height: 22 }} />
                      <Skeleton style={{ width: 72, height: 24, borderRadius: 999 }} />
                    </div>
                    <Skeleton style={{ width: '90%', height: 14, marginTop: 18 }} />
                    <Skeleton style={{ width: '70%', height: 14, marginTop: 10 }} />
                    <Skeleton style={{ width: '100%', height: 44, marginTop: 28 }} />
                  </li>
                ))}
              </ul>
            </>
          ) : visible.length === 0 && !hasNextPage ? (
            <div className="client-requests-state">
              <p>{t(emptyMessages[filter])}</p>
              {filter === 'all' && <Link className="landing-button landing-button-navy" to="/client/posts/new">{tr('أنشئ طلبك الأول', 'Create your first request')}</Link>}
            </div>
          ) : (
            <>
              <ul className="client-request-grid">
                {visible.map(post => (
                  <RequestCard key={post.id} post={post} now={now} title={categoryNames.get(post.category.id) ?? post.category.nameEn} />
                ))}
              </ul>
              {isFetchNextPageError && <p className="alert alert--error" role="alert">{tr('تعذّر تحميل المزيد من الطلبات.', "Couldn't load more requests.")}</p>}
              {hasNextPage && (
                <div className="client-requests-state">
                  <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => void fetchNextPage()}>
                    {isFetchingNextPage ? tr('جارٍ تحميل المزيد…', 'Loading more…') : tr('عرض المزيد من الطلبات', 'Show more requests')}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <LandingFooter />
    </div>
  )
}
