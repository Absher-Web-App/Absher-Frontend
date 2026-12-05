import { Link } from 'react-router'
import { useSession } from '../../app/providers/session'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { CalendarIcon, PinIcon } from '../../features/client/home/RequestCard'
import { useActiveJobs } from '../../features/provider/jobs/jobs.queries'
import { formatDateTime, jobStageCopy, loadErrorMessage } from '../../features/provider/providerLabels'
import { myOffersSource } from '../../features/provider/providerSources'
import { ArrowIcon } from '../../features/landing/components/LandingIcons'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { useLang } from '../../shared/i18n/i18n'
import { BriefcaseIcon, EmptyState, PageBody, PageHero, RefreshButton, SectionHead } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

export function ActiveJobsPage() {
  const session = useSession()
  const query = useActiveJobs(myOffersSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const categoryName = useCategoryName()
  const { tr, t } = useLang()

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={tr('أعمالي الجارية', 'My active jobs')}
        subtitle={tr('الأعمال التي اختارك العملاء لها. افتح أي عمل لرؤية بيانات التواصل وتحديث مرحلته.', 'Jobs clients chose you for. Open a job to see contact details and update its stage.')}
        back={{ to: '/provider', label: tr('لوحتي', 'Dashboard') }}
      >
        {query.data && (
          <div className="app-hero-chips">
            <span className="app-hero-chip"><strong>{query.data.jobs.length}</strong> {tr('عمل جارٍ', query.data.jobs.length === 1 ? 'active job' : 'active jobs')}</span>
          </div>
        )}
      </PageHero>

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">{tr('سجّل الدخول كمزوّد خدمة لعرض أعمالك.', 'Sign in as a service provider to view your jobs.')}</p>
        ) : query.isPending ? (
          <ContentSkeleton label={tr('جارٍ تحميل أعمالك الجارية…', 'Loading your active jobs…')} />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, { ar: 'أعمالك الجارية', en: 'your active jobs' })}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
          </EmptyState>
        ) : (
          <>
            <SectionHead
              title={tr('الأعمال الجارية', 'Active jobs')}
              action={<RefreshButton busy={query.isFetching} label={tr('تحديث', 'Refresh')} onClick={() => void query.refetch()} />}
            />
            {query.data.truncated && (
              <p className="alert alert--warning" role="alert">{tr(
                `تم فحص آخر ${query.data.scannedOffers} عروض فقط، وقد لا تظهر الأعمال الأقدم.`,
                `Only your latest ${query.data.scannedOffers} offers were checked, so older jobs may not appear.`,
              )}</p>
            )}
            {query.data.jobs.length === 0 ? (
              <EmptyState icon={<BriefcaseIcon />} title={tr('لا توجد لديك أعمال جارية.', 'You have no active jobs.')}>
                <p>{tr('عندما يختار عميل عرضك سيظهر العمل هنا.', 'When a client chooses your offer, the job will appear here.')}</p>
                <Link className="landing-button landing-button-navy" to="/provider/posts">{tr('تصفّح الطلبات المفتوحة', 'Browse open requests')}</Link>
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
                            {job.post.timingType === 'scheduled' ? tr('مجدول', 'Scheduled') : tr('بأسرع وقت', 'ASAP')}
                          </span>
                        </div>
                      </div>
                      <p className="client-request-description">{job.post.description}</p>

                      <div className="app-progress" aria-label={tr(`المرحلة ${stage.step} من 3: ${stage.label.ar}`, `Stage ${stage.step} of 3: ${stage.label.en}`)}>
                        <div className="app-progress-bar" aria-hidden="true">
                          {[1, 2, 3].map(step => <span key={step} data-done={step <= stage.step} />)}
                        </div>
                        <div className="app-progress-label" aria-hidden="true">
                          <strong>{t(stage.label)}</strong>
                          <span>{tr(`المرحلة ${stage.step} من 3`, `Stage ${stage.step} of 3`)}</span>
                        </div>
                      </div>

                      <div className="client-request-meta">
                        {job.post.timingType === 'scheduled' && <p><CalendarIcon />{formatDateTime(job.post.scheduledAt)}</p>}
                        <div className="client-request-row">
                          <p><PinIcon />{job.post.city}{tr('، ', ', ')}{job.post.area}</p>
                          <strong className="client-request-price" dir="ltr">{job.offeredPrice}</strong>
                        </div>
                      </div>

                      <div className="app-card-foot">
                        <Link className="landing-button landing-button-navy client-request-button" to={`/provider/jobs/${encodeURIComponent(job.post.id)}`}>
                          {tr('فتح العمل', 'Open job')}
                          <ArrowIcon />
                        </Link>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            <p className="app-table-note">{tr(
              `تم فحص ${query.data.scannedOffers} من ${query.data.totalOffers} عرض.`,
              `Checked ${query.data.scannedOffers} of ${query.data.totalOffers} offers.`,
            )}</p>
          </>
        )}
      </PageBody>
    </>
  )
}
