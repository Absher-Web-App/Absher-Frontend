import { useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { PinIcon } from '../../features/client/home/RequestCard'
import { DASHBOARD_RECENT_OFFERS } from '../../features/provider/dashboard/dashboard.summary'
import { useMyOffers } from '../../features/provider/offers/my-offers.queries'
import { getOfferStatusInfo } from '../../features/provider/offers/offer-status.rules'
import { loadErrorMessage, offerViewCopy } from '../../features/provider/providerLabels'
import { myOffersSource } from '../../features/provider/providerSources'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { useLang } from '../../shared/i18n/i18n'
import { EmptyState, PageBody, PageHero, Pager, RefreshButton, SectionHead, TagIcon } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function MyOffersPage() {
  const session = useSession()
  const [page, setPage] = useState(1)
  const query = useMyOffers({ page, pageSize: DASHBOARD_RECENT_OFFERS }, myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const categoryName = useCategoryName()
  const { tr, t } = useLang()

  const totalPages = query.data ? Math.max(1, Math.ceil(query.data.total / DASHBOARD_RECENT_OFFERS)) : 1
  // Evaluate expiry against the time the data was fetched; refetch-on-focus keeps it current.
  const rows = (query.data?.items ?? []).map(offer => ({ offer, info: getOfferStatusInfo(offer, query.dataUpdatedAt) }))

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={tr('عروضي', 'My offers')}
        subtitle={tr('تابع كل عرض قدّمته: ما زال بانتظار العميل، وما تحوّل إلى عمل، وما أُغلق.', 'Track every offer you made: still waiting for the client, turned into a job, or closed.')}
        back={{ to: '/provider', label: tr('لوحتي', 'Dashboard') }}
        actions={
          <Link className="landing-button landing-button-green" to="/provider/posts">
            {tr('قدّم عرضًا جديدًا', 'Make a new offer')}
            <ArrowIcon />
          </Link>
        }
      >
        {query.data && query.data.total > 0 && (
          <div className="app-hero-chips">
            <span className="app-hero-chip"><strong>{query.data.total}</strong> {tr('عرض مقدّم', query.data.total === 1 ? 'offer made' : 'offers made')}</span>
          </div>
        )}
      </PageHero>

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">{tr('سجّل الدخول كمزوّد خدمة لعرض عروضك.', 'Sign in as a service provider to view your offers.')}</p>
        ) : query.isPending ? (
          <ContentSkeleton label={tr('جارٍ تحميل عروضك…', 'Loading your offers…')} />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, { ar: 'عروضك', en: 'your offers' })}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
          </EmptyState>
        ) : query.data.total === 0 ? (
          <EmptyState icon={<TagIcon />} title={tr('لم تقدّم أي عروض بعد.', 'You have not made any offers yet.')}>
            <p>{tr('تصفّح الطلبات المفتوحة في مدينتك وقدّم سعرك على ما يناسبك.', 'Browse open requests in your city and offer your price on the ones that suit you.')}</p>
            <Link className="landing-button landing-button-navy" to="/provider/posts">{tr('تصفّح الطلبات المفتوحة', 'Browse open requests')}</Link>
          </EmptyState>
        ) : (
          <>
            <SectionHead
              title={tr('جميع عروضك', 'All your offers')}
              action={<RefreshButton busy={query.isFetching} label={tr('تحديث', 'Refresh')} onClick={() => void query.refetch()} />}
            />
            {rows.some(({ info }) => info.shouldRefetch) && (
              <p className="alert alert--warning" role="alert">{tr('تغيّرت بعض العروض منذ تحميل القائمة. اضغط «تحديث» لرؤية حالتها الحالية.', 'Some offers changed since the list loaded. Press "Refresh" to see their current status.')}</p>
            )}
            <ul className="client-request-grid">
              {rows.map(({ offer, info }) => {
                const view = offerViewCopy[info.view]
                return (
                  <li key={offer.id} className="client-request">
                    <div className="client-request-head">
                      <h3>{categoryName(offer.post.category)}</h3>
                      <div className="client-request-badges">
                        <span className="client-badge" data-tone={view.tone}>{t(view.label)}</span>
                      </div>
                    </div>
                    <p className="app-card-status">{t(view.description)}</p>
                    <div className="client-request-meta">
                      <p><PinIcon />{offer.post.city}{tr('، ', ', ')}{offer.post.area}</p>
                    </div>
                    <div className="app-price-pair">
                      <div><span>{tr('سعرك', 'Your price')}</span><strong dir="ltr">{offer.offeredPrice}</strong></div>
                      <div><span>{tr('السعر الأقصى', 'Max price')}</span><strong dir="ltr">{offer.post.maxPrice}</strong></div>
                    </div>
                    <div className="app-card-foot">
                      {/* Data minimisation: contact is shown only on the job page, never in lists. */}
                      {info.canSeeClientContact ? (
                        <Link className="landing-button landing-button-navy client-request-button" to={`/provider/jobs/${encodeURIComponent(offer.post.id)}`}>
                          {tr('فتح صفحة العمل', 'Open job page')}
                          <ArrowIcon />
                        </Link>
                      ) : (
                        <small className="app-muted">{tr('بيانات تواصل العميل تظهر فقط بعد قبول عرضك.', 'Client contact details appear only after your offer is accepted.')}</small>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            <Pager page={page} totalPages={totalPages} onChange={setPage} busy={query.isFetching} note={tr(`${query.data.total} عرض`, `${query.data.total} ${query.data.total === 1 ? 'offer' : 'offers'}`)} />
            {import.meta.env.DEV && (
              <details>
                <summary>{tr('بيانات الصفحة المخزّنة (للمطورين)', 'Cached page data (developers)')}</summary>
                <pre>{JSON.stringify(query.data, null, 2)}</pre>
              </details>
            )}
          </>
        )}
      </PageBody>
    </>
  )
}
