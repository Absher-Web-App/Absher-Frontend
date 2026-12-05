import type { ReactNode } from 'react'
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
import { useLang, type Text } from '../../shared/i18n/i18n'
import { Badge, BriefcaseIcon, PageBody, PageHero, SearchIcon, TagIcon, UserIcon, WalletIcon } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

// Each panel loads and fails on its own, so one broken request never blanks the whole dashboard.

function PanelError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { tr } = useLang()
  return (
    <div className="app-stack">
      <p className="alert alert--error" role="alert">{message}</p>
      <button type="button" className="app-btn app-btn-ghost" onClick={onRetry}>{tr('إعادة المحاولة', 'Try again')}</button>
    </div>
  )
}

function PanelLink({ to, children }: { to: string; children: string }) {
  return <Link className="app-link-arrow app-panel-foot" to={to}>{children} <ArrowIcon /></Link>
}

function ActiveJobsPanel() {
  const query = useActiveJobs(myOffersSource)
  const categoryName = useCategoryName()
  const { tr, t } = useLang()

  let body
  if (query.isPending) body = <ContentSkeleton label={tr('جارٍ تحميل أعمالك الجارية…', 'Loading your active jobs…')} rows={2} />
  else if (query.isError) body = <PanelError message={loadErrorMessage(query.error, { ar: 'أعمالك الجارية', en: 'your active jobs' })} onRetry={() => void query.refetch()} />
  else if (query.data.jobs.length === 0) body = <p className="app-muted">{tr('لا توجد أعمال جارية حاليًا. عندما يختار عميل عرضك سيظهر العمل هنا.', 'No active jobs right now. When a client chooses your offer, the job will appear here.')}</p>
  else {
    body = (
      <>
        <p className="app-panel-figure"><strong>{query.data.jobs.length}</strong> {tr('عمل جارٍ', query.data.jobs.length === 1 ? 'active job' : 'active jobs')}</p>
        <ul className="app-mini-list">
          {query.data.jobs.slice(0, 3).map(job => {
            const stage = jobStageCopy[job.post.status]
            return (
              <li key={job.post.id}>
                <span className="app-mini-main">
                  <Link to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>{categoryName(job.post.category)}</Link>
                  <small>{job.post.city}{tr('، ', ', ')}{job.post.area}</small>
                </span>
                <span className="app-mini-side">
                  <Badge tone="active">{t(stage.label)}</Badge>
                  <small className="app-muted">{tr(`المرحلة ${stage.step} من 3`, `Stage ${stage.step} of 3`)}</small>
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
        <h2 id="dashboard-active-jobs"><BriefcaseIcon />{tr('الأعمال الجارية', 'Active jobs')}</h2>
      </div>
      {body}
      <PanelLink to="/provider/jobs">{tr('عرض كل الأعمال', 'View all jobs')}</PanelLink>
    </section>
  )
}

function OffersPanel() {
  const query = useMyOffers({ page: 1, pageSize: DASHBOARD_RECENT_OFFERS }, myOffersSource)
  const categoryName = useCategoryName()
  const { tr, t } = useLang()

  let body
  if (query.isPending) body = <ContentSkeleton label={tr('جارٍ تحميل عروضك…', 'Loading your offers…')} rows={2} />
  else if (query.isError) body = <PanelError message={loadErrorMessage(query.error, { ar: 'عروضك', en: 'your offers' })} onRetry={() => void query.refetch()} />
  else {
    const summary = summarizeRecentOffers(query.data, query.dataUpdatedAt)
    body = summary.total === 0 ? (
      <p className="app-muted">
        {tr('لم تقدّم أي عروض بعد.', "You haven't made any offers yet.")}{' '}
        <Link to="/provider/posts">{tr('تصفّح الطلبات المفتوحة', 'Browse open requests')}</Link>{' '}
        {tr('لتقديم عرضك الأول.', 'to make your first offer.')}
      </p>
    ) : (
      <>
        <p className="app-panel-figure"><strong>{summary.total}</strong> {tr('عرض', summary.total === 1 ? 'offer' : 'offers')} {query.isFetching && <small>· {tr('جارٍ التحديث…', 'Updating…')}</small>}</p>
        <div className="app-panel-summary" aria-label={summary.hasMore ? tr(`آخر ${summary.recent.length} عروض`, `Latest ${summary.recent.length} offers`) : tr('كل العروض', 'All offers')}>
          <Badge tone="active">{summary.active} {tr('نشطة', 'active')}</Badge>
          <Badge tone="waiting">{summary.pending} {tr('بانتظار العميل', 'waiting for client')}</Badge>
          <Badge tone="expired">{summary.history} {tr('مغلقة', 'closed')}</Badge>
        </div>
        {summary.needsRefresh && (
          <p className="alert alert--warning" role="alert">
            {tr('تغيّرت بعض العروض منذ التحميل.', 'Some offers changed since loading.')}{' '}
            <button type="button" className="app-btn app-btn-ghost" disabled={query.isFetching} onClick={() => { void query.refetch() }}>{tr('تحديث', 'Refresh')}</button>
          </p>
        )}
        <ul className="app-mini-list">
          {summary.recent.map(offer => {
            const view = offerViewCopy[getOfferStatusInfo(offer, query.dataUpdatedAt).view]
            return (
              <li key={offer.id}>
                <span className="app-mini-main">
                  <strong>{categoryName(offer.post.category)}</strong>
                  <small>{offer.post.city} · {tr('عرضك', 'Your offer')} <span dir="ltr">{offer.offeredPrice}</span></small>
                </span>
                <span className="app-mini-side"><Badge tone={view.tone}>{t(view.label)}</Badge></span>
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
        <h2 id="dashboard-offers"><TagIcon />{tr('عروضي', 'My offers')}</h2>
      </div>
      {body}
      <PanelLink to="/provider/offers">{tr('عرض كل العروض', 'View all offers')}</PanelLink>
    </section>
  )
}

/** GET /v1/payments/earnings page 1, shared with the Earnings page cache. */
function EarningsPanel() {
  const query = useEarnings({ page: 1, pageSize: EARNINGS_PAGE_SIZE }, earningsSource)
  const { tr, t } = useLang()

  let body
  if (query.isPending) body = <ContentSkeleton label={tr('جارٍ تحميل الأرباح…', 'Loading earnings…')} rows={2} />
  else if (query.isError) body = <PanelError message={loadErrorMessage(query.error, { ar: 'أرباحك', en: 'your earnings' })} onRetry={() => void query.refetch()} />
  else if (query.data.total === 0) body = <p className="app-muted">{tr('لا توجد مدفوعات بعد. يُحجز المبلغ عندما يقبل العميل أحد عروضك.', 'No payments yet. The amount is held when a client accepts one of your offers.')}</p>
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
                  {info.payout !== null && <small>{tr('مستحقاتك', 'Your payout')} <span dir="ltr">{formatAmount(info.payout, query.data.currency)}</span></small>}
                </span>
                <span className="app-mini-side"><Badge tone={view.tone}>{t(view.label)}</Badge></span>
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
        <h2 id="dashboard-earnings"><WalletIcon />{tr('الأرباح', 'Earnings')}</h2>
      </div>
      {body}
      <PanelLink to="/provider/earnings">{tr('عرض كل الأرباح', 'View all earnings')}</PanelLink>
    </section>
  )
}

const shortcuts: { to: string; label: Text; hint: Text; icon: ReactNode }[] = [
  { to: '/provider/posts', label: { ar: 'الطلبات المفتوحة', en: 'Open requests' }, hint: { ar: 'قدّم عروضًا جديدة', en: 'Make new offers' }, icon: <SearchIcon /> },
  { to: '/provider/offers', label: { ar: 'عروضي', en: 'My offers' }, hint: { ar: 'تابع حالة عروضك', en: 'Track your offers' }, icon: <TagIcon /> },
  { to: '/provider/jobs', label: { ar: 'أعمالي', en: 'My jobs' }, hint: { ar: 'الأعمال الجارية', en: 'Active jobs' }, icon: <BriefcaseIcon /> },
  { to: '/provider/earnings', label: { ar: 'الأرباح', en: 'Earnings' }, hint: { ar: 'المحجوز والمحوّل', en: 'Held and paid out' }, icon: <WalletIcon /> },
]

export function ProviderDashboardPage() {
  const session = useSession()
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const { tr, t } = useLang()

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={tr('لوحة المزوّد', 'Provider dashboard')}
        subtitle={tr('نظرة سريعة على أعمالك الجارية وعروضك وأرباحك، في مكان واحد.', 'Your active jobs, offers and earnings at a glance, in one place.')}
        actions={
          <>
            <Link className="landing-button landing-button-green" to="/provider/posts">
              {tr('تصفّح الطلبات المفتوحة', 'Browse open requests')}
              <ArrowIcon />
            </Link>
            <Link className="landing-button app-hero-ghost" to="/provider/profile">
              <UserIcon />
              {tr('ملفي الشخصي', 'My profile')}
            </Link>
          </>
        }
      />

      <PageBody>
        <nav className="app-shortcuts-nav" aria-label={tr('أقسام المزوّد', 'Provider sections')}>
          <ul className="app-shortcuts">
            {shortcuts.map(item => (
              <li key={item.to}>
                <Link className="app-shortcut" to={item.to}>
                  <span className="app-shortcut-icon">{item.icon}</span>
                  <span className="app-shortcut-text"><strong>{t(item.label)}</strong><small>{t(item.hint)}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {!isProvider ? (
          <p className="alert alert--warning" role="alert">{tr('سجّل الدخول كمزوّد خدمة لعرض لوحتك.', 'Sign in as a service provider to view your dashboard.')}</p>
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
