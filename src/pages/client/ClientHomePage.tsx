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
import { ArrowIcon, ShieldIcon, StarIcon, UsersIcon } from '../../features/landing/components/LandingIcons'
import { heroStats } from '../../features/landing/landingContent'
import { Skeleton, SkeletonStatus } from '../../shared/ui/Skeleton'
import '../public/LandingPage.css'
import './ClientHomePage.css'

const statIcons = { star: <StarIcon />, shield: <ShieldIcon />, users: <UsersIcon /> }

const emptyMessages: Record<RequestFilter, string> = {
  all: 'لا توجد لديك طلبات بعد.',
  active: 'لا توجد طلبات قيد التنفيذ.',
  completed: 'لا توجد طلبات مكتملة.',
  waiting: 'لا توجد طلبات بانتظار المزودين.',
  cancelled: 'لا توجد طلبات ملغية.',
}

export function ClientHomePage() {
  const { data, isError, isFetchNextPageError, isFetching, isFetchingNextPage, isPaused, hasNextPage, fetchNextPage, refetch } = useMyPosts()
  const posts = useMemo(
    () => [...new Map(data?.pages.flatMap(page => page.items.map(post => [post.id, post] as const))).values()],
    [data],
  )
  const categories = useCategories()
  const now = usePostExpiry(posts, refetch)
  const [filter, setFilter] = useState<RequestFilter>('all')

  const categoryNames = useMemo(
    () => new Map(categories.data?.map(category => [category.id, category.nameAr || category.nameEn])),
    [categories.data],
  )
  const visible = posts.filter(post => matchesFilter(post, filter, now))

  return (
    <div className="landing client-home" dir="rtl" lang="ar" id="top">
      <ClientHeader />

      <main>
        <section className="client-hero" style={{ '--client-hero-image': `url(${heroImage})` } as CSSProperties} aria-labelledby="client-hero-title">
          <div className="landing-container client-hero-inner">
            <h1 id="client-hero-title">طلباتي</h1>
            <p>تابع جميع طلباتك وعروض المزودين.</p>
            <Link className="landing-button landing-button-green landing-button-lg client-hero-cta" to="/client/posts/new">
              اطلب خدمة جديدة
              <ArrowIcon />
            </Link>
            <ul className="landing-stats client-hero-stats">
              {heroStats.map(stat => <li key={stat.label}>{statIcons[stat.icon]}{stat.label}</li>)}
            </ul>
          </div>
        </section>

        <section className="landing-container client-requests" aria-labelledby="client-requests-title">
          <h2 id="client-requests-title" className="landing-title">جميع طلباتك :</h2>

          <div className="client-filters" role="group" aria-label="تصفية الطلبات">
            {requestFilters.map(item => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isError && !isFetchNextPageError ? (
            <div className="client-requests-state" role="alert">
              <p>تعذّر تحميل طلباتك.</p>
              <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => { void refetch() }}>
                إعادة المحاولة
              </button>
            </div>
          ) : !data && isPaused ? (
            <p className="client-requests-state" role="status">بانتظار الاتصال لتحميل طلباتك…</p>
          ) : !data ? (
            <>
              <SkeletonStatus label="جارٍ تحميل طلباتك…" />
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
              <p>{emptyMessages[filter]}</p>
              {filter === 'all' && <Link className="landing-button landing-button-navy" to="/client/posts/new">أنشئ طلبك الأول</Link>}
            </div>
          ) : (
            <>
              <ul className="client-request-grid">
                {visible.map(post => (
                  <RequestCard key={post.id} post={post} now={now} title={categoryNames.get(post.category.id) ?? post.category.nameEn} />
                ))}
              </ul>
              {isFetchNextPageError && <p className="client-requests-state" role="alert">تعذّر تحميل المزيد من الطلبات.</p>}
              {hasNextPage && (
                <div className="client-requests-state">
                  <button type="button" className="landing-button landing-button-navy" disabled={isFetching} onClick={() => void fetchNextPage()}>
                    {isFetchingNextPage ? 'جارٍ تحميل المزيد…' : 'عرض المزيد من الطلبات'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <LandingFooter sectionBase="/" />
    </div>
  )
}
