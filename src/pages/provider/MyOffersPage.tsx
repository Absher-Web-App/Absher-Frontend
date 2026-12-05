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
import { EmptyState, PageBody, PageHero, Pager, RefreshButton, SectionHead, TagIcon } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function MyOffersPage() {
  const session = useSession()
  const [page, setPage] = useState(1)
  const query = useMyOffers({ page, pageSize: DASHBOARD_RECENT_OFFERS }, myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const categoryName = useCategoryName()

  const totalPages = query.data ? Math.max(1, Math.ceil(query.data.total / DASHBOARD_RECENT_OFFERS)) : 1
  // Evaluate expiry against the time the data was fetched; refetch-on-focus keeps it current.
  const rows = (query.data?.items ?? []).map(offer => ({ offer, info: getOfferStatusInfo(offer, query.dataUpdatedAt) }))

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title="عروضي"
        subtitle="تابع كل عرض قدّمته: ما زال بانتظار العميل، وما تحوّل إلى عمل، وما أُغلق."
        back={{ to: '/provider', label: 'لوحتي' }}
        actions={
          <Link className="landing-button landing-button-green" to="/provider/posts">
            قدّم عرضًا جديدًا
            <ArrowIcon />
          </Link>
        }
      >
        {query.data && query.data.total > 0 && (
          <div className="app-hero-chips">
            <span className="app-hero-chip"><strong>{query.data.total}</strong> عرض مقدّم</span>
          </div>
        )}
      </PageHero>

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض عروضك.</p>
        ) : query.isPending ? (
          <ContentSkeleton label="جارٍ تحميل عروضك…" />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, 'عروضك')}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
          </EmptyState>
        ) : query.data.total === 0 ? (
          <EmptyState icon={<TagIcon />} title="لم تقدّم أي عروض بعد.">
            <p>تصفّح الطلبات المفتوحة في مدينتك وقدّم سعرك على ما يناسبك.</p>
            <Link className="landing-button landing-button-navy" to="/provider/posts">تصفّح الطلبات المفتوحة</Link>
          </EmptyState>
        ) : (
          <>
            <SectionHead
              title="جميع عروضك"
              action={<RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />}
            />
            {rows.some(({ info }) => info.shouldRefetch) && (
              <p className="alert alert--warning" role="alert">تغيّرت بعض العروض منذ تحميل القائمة. اضغط «تحديث» لرؤية حالتها الحالية.</p>
            )}
            <ul className="client-request-grid">
              {rows.map(({ offer, info }) => {
                const view = offerViewCopy[info.view]
                return (
                  <li key={offer.id} className="client-request">
                    <div className="client-request-head">
                      <h3>{categoryName(offer.post.category)}</h3>
                      <div className="client-request-badges">
                        <span className="client-badge" data-tone={view.tone}>{view.label}</span>
                      </div>
                    </div>
                    <p className="app-card-status">{view.description}</p>
                    <div className="client-request-meta">
                      <p><PinIcon />{offer.post.city}، {offer.post.area}</p>
                    </div>
                    <div className="app-price-pair">
                      <div><span>سعرك</span><strong>{offer.offeredPrice}</strong></div>
                      <div><span>السعر الأقصى</span><strong>{offer.post.maxPrice}</strong></div>
                    </div>
                    <div className="app-card-foot">
                      {/* Data minimisation: contact is shown only on the job page, never in lists. */}
                      {info.canSeeClientContact ? (
                        <Link className="landing-button landing-button-navy client-request-button" to={`/provider/jobs/${encodeURIComponent(offer.post.id)}`}>
                          فتح صفحة العمل
                          <ArrowIcon />
                        </Link>
                      ) : (
                        <small className="app-muted">بيانات تواصل العميل تظهر فقط بعد قبول عرضك.</small>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            <Pager page={page} totalPages={totalPages} onChange={setPage} busy={query.isFetching} note={`${query.data.total} عرض`} />
            {import.meta.env.DEV && (
              <details>
                <summary>بيانات الصفحة المخزّنة (للمطورين)</summary>
                <pre>{JSON.stringify(query.data, null, 2)}</pre>
              </details>
            )}
          </>
        )}
      </PageBody>
    </>
  )
}
