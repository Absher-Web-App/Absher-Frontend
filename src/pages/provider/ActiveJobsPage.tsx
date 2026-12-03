import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { useActiveJobs } from '../../features/provider/jobs/jobs.queries'
import { jobStageInfo } from '../../features/provider/jobs/jobs.rules'
import { myOffersSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

export function ActiveJobsPage() {
  const session = useSession()
  const query = useActiveJobs(myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'

  return (
    <section>
      <p><Link to="/provider">→ لوحتي</Link></p>
      <h1>أعمالي الجارية</h1>

      {!isProvider ? (
        <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض أعمالك.</p>
      ) : query.isPending ? (
        <ContentSkeleton label="جارٍ تحميل أعمالك الجارية…" />
      ) : query.isError ? (
        <div className="alert alert--error" role="alert">
          <p>{describeLoadError(query.error, 'active jobs')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
        </div>
      ) : (
        <>
          {query.data.truncated && (
            <p className="alert alert--warning" role="alert">تم فحص آخر {query.data.scannedOffers} عروض فقط، وقد لا تظهر الأعمال الأقدم.</p>
          )}
          {query.data.jobs.length === 0 ? (
            <p>لا توجد لديك أعمال جارية. عندما يختار عميل عرضك سيظهر العمل هنا.</p>
          ) : (
            <ul>
              {query.data.jobs.map(job => {
                const stage = jobStageInfo[job.post.status]
                return (
                  <li key={job.post.id}>
                    <strong>{job.post.category.nameEn}</strong> — {job.post.city}, {job.post.area} — {job.offeredPrice}{' '}
                    — المرحلة {stage.step}/3: <strong>{stage.label}</strong>{' '}
                    <Link to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>فتح العمل ←</Link>
                  </li>
                )
              })}
            </ul>
          )}
          <p>
            <small>
              تم فحص {query.data.scannedOffers} من {query.data.totalOffers} عرض.
              {query.isFetching ? ' جارٍ التحديث…' : ''}
            </small>{' '}
            <button type="button" disabled={query.isFetching} onClick={() => { void query.refetch() }}>تحديث</button>
          </p>
        </>
      )}
    </section>
  )
}
