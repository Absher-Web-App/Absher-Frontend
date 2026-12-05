import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { CalendarIcon, PinIcon } from '../../features/client/home/RequestCard'
import { useActiveJobs } from '../../features/provider/jobs/jobs.queries'
import { formatDateTime, jobStageCopy, loadErrorMessage } from '../../features/provider/providerLabels'
import { myOffersSource } from '../../features/provider/providerSources'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { BriefcaseIcon, EmptyState, PageBody, PageHero, RefreshButton, SectionHead } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function ActiveJobsPage() {
  const session = useSession()
  const query = useActiveJobs(myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const categoryName = useCategoryName()

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title="أعمالي الجارية"
        subtitle="الأعمال التي اختارك العملاء لها. افتح أي عمل لرؤية بيانات التواصل وتحديث مرحلته."
        back={{ to: '/provider', label: 'لوحتي' }}
      >
        {query.data && (
          <div className="app-hero-chips">
            <span className="app-hero-chip"><strong>{query.data.jobs.length}</strong> عمل جارٍ</span>
          </div>
        )}
      </PageHero>

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض أعمالك.</p>
        ) : query.isPending ? (
          <ContentSkeleton label="جارٍ تحميل أعمالك الجارية…" />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, 'أعمالك الجارية')}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
          </EmptyState>
        ) : (
          <>
            <SectionHead
              title="الأعمال الجارية"
              action={<RefreshButton busy={query.isFetching} onClick={() => void query.refetch()} />}
            />
            {query.data.truncated && (
              <p className="alert alert--warning" role="alert">تم فحص آخر {query.data.scannedOffers} عروض فقط، وقد لا تظهر الأعمال الأقدم.</p>
            )}
            {query.data.jobs.length === 0 ? (
              <EmptyState icon={<BriefcaseIcon />} title="لا توجد لديك أعمال جارية.">
                <p>عندما يختار عميل عرضك سيظهر العمل هنا.</p>
                <Link className="landing-button landing-button-navy" to="/provider/posts">تصفّح الطلبات المفتوحة</Link>
              </EmptyState>
            ) : (
              <ul className="client-request-grid">
                {query.data.jobs.map(job => {
                  const stage = jobStageCopy[job.post.status]
                  return (
                    <li key={job.post.id} className="client-request">
                      <div className="client-request-head">
                        <h3>{categoryName(job.post.category)}</h3>
                        <div className="client-request-badges">
                          <span className="client-badge client-badge-timing" data-tone={job.post.timingType}>
                            {job.post.timingType === 'scheduled' ? 'مجدول' : 'بأسرع وقت'}
                          </span>
                        </div>
                      </div>
                      <p className="client-request-description">{job.post.description}</p>

                      <div className="app-progress" aria-label={`المرحلة ${stage.step} من 3: ${stage.label}`}>
                        <div className="app-progress-bar" aria-hidden="true">
                          {[1, 2, 3].map(step => <span key={step} data-done={step <= stage.step} />)}
                        </div>
                        <div className="app-progress-label" aria-hidden="true">
                          <strong>{stage.label}</strong>
                          <span>المرحلة {stage.step} من 3</span>
                        </div>
                      </div>

                      <div className="client-request-meta">
                        {job.post.timingType === 'scheduled' && <p><CalendarIcon />{formatDateTime(job.post.scheduledAt)}</p>}
                        <div className="client-request-row">
                          <p><PinIcon />{job.post.city}، {job.post.area}</p>
                          <strong className="client-request-price">{job.offeredPrice}</strong>
                        </div>
                      </div>

                      <div className="app-card-foot">
                        <Link className="landing-button landing-button-navy client-request-button" to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>
                          فتح العمل
                          <ArrowIcon />
                        </Link>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            <p className="app-table-note">تم فحص {query.data.scannedOffers} من {query.data.totalOffers} عرض.</p>
          </>
        )}
      </PageBody>
    </>
  )
}
