import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { DASHBOARD_RECENT_OFFERS, summarizeRecentOffers } from '../../features/provider/dashboard/dashboard.summary'
import { EarningsTotalsView } from '../../features/provider/earnings/components/EarningsTotalsView'
import { EARNINGS_PAGE_SIZE, useEarnings } from '../../features/provider/earnings/earnings.queries'
import { formatAmount, getEarningInfo } from '../../features/provider/earnings/earnings.rules'
import { useActiveJobs } from '../../features/provider/jobs/jobs.queries'
import { useMyOffers } from '../../features/provider/offers/my-offers.queries'
import { getOfferStatusInfo } from '../../features/provider/offers/offer-status.rules'
import { earningViewCopy, jobStageCopy, loadErrorMessage, offerViewCopy } from '../../features/provider/providerLabels'
import { earningsSource, myOffersSource } from '../../features/provider/providerSources'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { Badge, BriefcaseIcon, PageBody, PageHero, SearchIcon, TagIcon, UserIcon, WalletIcon } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

// Each panel loads and fails on its own, so one broken request never blanks the whole dashboard.

function PanelError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="app-stack">
      <p className="alert alert--error" role="alert">{message}</p>
      <button type="button" className="app-btn app-btn-ghost" onClick={onRetry}>إعادة المحاولة</button>
    </div>
  )
}

function PanelLink({ to, children }: { to: string; children: string }) {
  return <Link className="app-link-arrow app-panel-foot" to={to}>{children} <ArrowIcon /></Link>
}

function ActiveJobsPanel() {
  const query = useActiveJobs(myOffersSource)
  const categoryName = useCategoryName()

  let body
  if (query.isPending) body = <ContentSkeleton label="جارٍ تحميل أعمالك الجارية…" rows={2} />
  else if (query.isError) body = <PanelError message={loadErrorMessage(query.error, 'أعمالك الجارية')} onRetry={() => void query.refetch()} />
  else if (query.data.jobs.length === 0) body = <p className="app-muted">لا توجد أعمال جارية حاليًا. عندما يختار عميل عرضك سيظهر العمل هنا.</p>
  else {
    body = (
      <>
        <p className="app-panel-figure"><strong>{query.data.jobs.length}</strong> عمل جارٍ</p>
        <ul className="app-mini-list">
          {query.data.jobs.slice(0, 3).map(job => {
            const stage = jobStageCopy[job.post.status]
            return (
              <li key={job.post.id}>
                <span className="app-mini-main">
                  <Link to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>{categoryName(job.post.category)}</Link>
                  <small>{job.post.city}، {job.post.area}</small>
                </span>
                <span className="app-mini-side">
                  <Badge tone="active">{stage.label}</Badge>
                  <small className="app-muted">المرحلة {stage.step} من 3</small>
                </span>
              </li>
            )
          })}
        </ul>
      </>
    )
  }

  return (
    <section className="app-card app-panel" aria-labelledby="dashboard-active-jobs">
      <div className="app-panel-head">
        <h2 id="dashboard-active-jobs"><BriefcaseIcon />الأعمال الجارية</h2>
      </div>
      {body}
      <PanelLink to="/provider/jobs">عرض كل الأعمال</PanelLink>
    </section>
  )
}

function OffersPanel() {
  const query = useMyOffers({ page: 1, pageSize: DASHBOARD_RECENT_OFFERS }, myOffersSource)
  const categoryName = useCategoryName()

  let body
  if (query.isPending) body = <ContentSkeleton label="جارٍ تحميل عروضك…" rows={2} />
  else if (query.isError) body = <PanelError message={loadErrorMessage(query.error, 'عروضك')} onRetry={() => void query.refetch()} />
  else {
    const summary = summarizeRecentOffers(query.data, query.dataUpdatedAt)
    body = summary.total === 0 ? (
      <p className="app-muted">لم تقدّم أي عروض بعد. <Link to="/provider/posts">تصفّح الطلبات المفتوحة</Link> لتقديم عرضك الأول.</p>
    ) : (
      <>
        <p className="app-panel-figure"><strong>{summary.total}</strong> عرض {query.isFetching && <small>· جارٍ التحديث…</small>}</p>
        <div className="app-panel-summary" aria-label={summary.hasMore ? `آخر ${summary.recent.length} عروض` : 'كل العروض'}>
          <Badge tone="active">{summary.active} نشطة</Badge>
          <Badge tone="waiting">{summary.pending} بانتظار العميل</Badge>
          <Badge tone="expired">{summary.history} مغلقة</Badge>
        </div>
        {summary.needsRefresh && (
          <p className="alert alert--warning" role="alert">
            تغيّرت بعض العروض منذ التحميل.{' '}
            <button type="button" className="app-btn app-btn-ghost" disabled={query.isFetching} onClick={() => { void query.refetch() }}>تحديث</button>
          </p>
        )}
        <ul className="app-mini-list">
          {summary.recent.map(offer => {
            const view = offerViewCopy[getOfferStatusInfo(offer, query.dataUpdatedAt).view]
            return (
              <li key={offer.id}>
                <span className="app-mini-main">
                  <strong>{categoryName(offer.post.category)}</strong>
                  <small>{offer.post.city} · عرضك {offer.offeredPrice}</small>
                </span>
                <span className="app-mini-side"><Badge tone={view.tone}>{view.label}</Badge></span>
              </li>
            )
          })}
        </ul>
      </>
    )
  }

  return (
    <section className="app-card app-panel" aria-labelledby="dashboard-offers">
      <div className="app-panel-head">
        <h2 id="dashboard-offers"><TagIcon />عروضي</h2>
      </div>
      {body}
      <PanelLink to="/provider/offers">عرض كل العروض</PanelLink>
    </section>
  )
}

/** GET /v1/payments/earnings page 1, shared with the Earnings page cache. */
function EarningsPanel() {
  const query = useEarnings({ page: 1, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)

  let body
  if (query.isPending) body = <ContentSkeleton label="جارٍ تحميل الأرباح…" rows={2} />
  else if (query.isError) body = <PanelError message={loadErrorMessage(query.error, 'أرباحك')} onRetry={() => void query.refetch()} />
  else if (query.data.total === 0) body = <p className="app-muted">لا توجد مدفوعات بعد. يُحجز المبلغ عندما يقبل العميل أحد عروضك.</p>
  else {
    body = (
      <>
        <EarningsTotalsView page={query.data} />
        <ul className="app-mini-list">
          {query.data.items.slice(0, 3).map(entry => {
            const info = getEarningInfo(entry)
            const view = earningViewCopy[info.view]
            return (
              <li key={entry.id}>
                <span className="app-mini-main">
                  <strong className="app-ref" title={entry.postId}>{entry.postId}</strong>
                  {info.payout !== null && <small>مستحقاتك {formatAmount(info.payout, query.data.currency)}</small>}
                </span>
                <span className="app-mini-side"><Badge tone={view.tone}>{view.label}</Badge></span>
              </li>
            )
          })}
        </ul>
      </>
    )
  }

  return (
    <section className="app-card app-panel" aria-labelledby="dashboard-earnings">
      <div className="app-panel-head">
        <h2 id="dashboard-earnings"><WalletIcon />الأرباح</h2>
      </div>
      {body}
      <PanelLink to="/provider/earnings">عرض كل الأرباح</PanelLink>
    </section>
  )
}

const shortcuts = [
  { to: '/provider/posts', label: 'الطلبات المفتوحة', hint: 'قدّم عروضًا جديدة', icon: <SearchIcon /> },
  { to: '/provider/offers', label: 'عروضي', hint: 'تابع حالة عروضك', icon: <TagIcon /> },
  { to: '/provider/jobs', label: 'أعمالي', hint: 'الأعمال الجارية', icon: <BriefcaseIcon /> },
  { to: '/provider/earnings', label: 'الأرباح', hint: 'المحجوز والمحوّل', icon: <WalletIcon /> },
]

export function ProviderDashboardPage() {
  const session = useSession()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title="لوحة المزوّد"
        subtitle="نظرة سريعة على أعمالك الجارية وعروضك وأرباحك، في مكان واحد."
        actions={
          <>
            <Link className="landing-button landing-button-green" to="/provider/posts">
              تصفّح الطلبات المفتوحة
              <ArrowIcon />
            </Link>
            <Link className="landing-button app-hero-ghost" to="/provider/profile">
              <UserIcon />
              ملفي الشخصي
            </Link>
          </>
        }
      />

      <PageBody>
        <nav className="app-shortcuts-nav" aria-label="أقسام المزوّد">
          <ul className="app-shortcuts">
            {shortcuts.map(item => (
              <li key={item.to}>
                <Link className="app-shortcut" to={item.to}>
                  <span className="app-shortcut-icon">{item.icon}</span>
                  <span className="app-shortcut-text"><strong>{item.label}</strong><small>{item.hint}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {!isProvider ? (
          <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض لوحتك.</p>
        ) : (
          <div className="app-panels">
            <ActiveJobsPanel />
            <OffersPanel />
            <EarningsPanel />
          </div>
        )}
      </PageBody>
    </>
  )
}
