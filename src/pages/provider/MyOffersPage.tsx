import { useState } from 'react'
import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { DASHBOARD_RECENT_OFFERS, describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { useMyOffers } from '../../features/provider/offers/my-offers.queries'
import { getOfferStatusInfo } from '../../features/provider/offers/offer-status.rules'
import { myOffersSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

export function MyOffersPage() {
  const session = useSession()
  const [page, setPage] = useState(1)
  const query = useMyOffers({ page, pageSize: DASHBOARD_RECENT_OFFERS }, myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'

  const totalPages = query.data ? Math.max(1, Math.ceil(query.data.total / DASHBOARD_RECENT_OFFERS)) : 1
  // Evaluate expiry against the time the data was fetched; refetch-on-focus keeps it current.
  const rows = (query.data?.items ?? []).map(offer => ({ offer, info: getOfferStatusInfo(offer, query.dataUpdatedAt) }))

  return (
    <section>
      <p><Link to="/provider">→ لوحتي</Link></p>
      <h1>عروضي</h1>

      {!isProvider ? (
        <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض عروضك.</p>
      ) : query.isPending ? (
        <ContentSkeleton label="جارٍ تحميل عروضك…" />
      ) : query.isError ? (
        <div className="alert alert--error" role="alert">
          <p>{describeLoadError(query.error, 'offers')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
        </div>
      ) : query.data.total === 0 ? (
        <p>لم تقدّم أي عروض بعد. <Link to="/provider/posts">تصفّح الطلبات المفتوحة</Link></p>
      ) : (
        <>
          {rows.some(({ info }) => info.shouldRefetch) && (
            <p className="alert alert--warning" role="alert">
              تغيّرت بعض العروض منذ تحميل القائمة.{' '}
              <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>تحديث</button>
            </p>
          )}
          <table>
            <thead>
              <tr><th>العرض</th><th>الخدمة</th><th>الحالة</th><th>المجموعة</th><th>الحالة الخام (العرض / الطلب)</th><th>سعرك</th><th>السعر الأقصى</th><th>تواصل العميل</th></tr>
            </thead>
            <tbody>
              {rows.map(({ offer, info }) => (
                <tr key={offer.id}>
                  <td>{offer.id}</td>
                  <td>{offer.post.category.nameEn} — {offer.post.city}, {offer.post.area}</td>
                  <td><strong>{info.label}</strong><br /><small>{info.description}</small></td>
                  <td>{info.group}</td>
                  <td><small>{offer.status} / {offer.post.status}</small></td>
                  <td>{offer.offeredPrice}</td>
                  <td>{offer.post.maxPrice}</td>
                  {/* Data minimisation: contact is shown only on the job page, never in lists. */}
                  <td>{info.canSeeClientContact
                    ? <Link to={`/provider/jobs/${encodeURIComponent(offer.post.id)}`}>في صفحة العمل</Link>
                    : 'مخفي'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>السابق</button>{' '}
            صفحة {page} من {totalPages} ({query.data.total} عرض){query.isFetching ? ' — جارٍ التحديث…' : ''}{' '}
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>التالي</button>
          </p>
          {import.meta.env.DEV && (
            <details>
              <summary>بيانات الصفحة المخزّنة (للمطورين)</summary>
              <pre>{JSON.stringify(query.data, null, 2)}</pre>
            </details>
          )}
        </>
      )}
    </section>
  )
}
