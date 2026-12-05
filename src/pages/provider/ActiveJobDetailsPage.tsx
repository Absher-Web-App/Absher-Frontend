import { Link, useParams } from 'react-router'
import { useSession } from '../../app/providers/session'
import { ChatPostLink } from '../../features/chat/components/ChatLinks'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { ClientContactCard } from '../../features/provider/jobs/components/ClientContactCard'
import { DepartAction } from '../../features/provider/jobs/components/DepartAction'
import { StartAction } from '../../features/provider/jobs/components/StartAction'
import { useJobAction } from '../../features/provider/jobs/job-actions.mutations'
import { useActiveJob } from '../../features/provider/jobs/jobs.queries'
import { formatDateTime, jobStageCopy, jobSteps, loadErrorMessage } from '../../features/provider/providerLabels'
import { jobActionSource, myOffersSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { BriefcaseIcon, CheckIcon, EmptyState, PageBody, PageHero, PhoneIcon, RefreshButton, RoadIcon, ToolIcon } from '../../layouts/PageParts'
import { heroImages } from '../../layouts/heroImages'

const stepIcons = [<CheckIcon key="assigned" />, <RoadIcon key="road" />, <ToolIcon key="tool" />]

export function ActiveJobDetailsPage() {
  const { postId = '' } = useParams()
  const session = useSession()
  const query = useActiveJob(postId, myOffersSource)
  // Page-level, so a conflict message survives the job disappearing after refetch.
  const action = useJobAction(jobActionSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const job = query.data
  const categoryName = useCategoryName()

  const actionFeedback = (
    <>
      {action.error && <p className="alert alert--error" role="alert">{action.error.message}</p>}
      {action.lastSuccess?.action === 'depart' && job?.post.status === 'on_the_way' && (
        <p className="alert alert--success" role="status">تم تسجيلك في الطريق إلى العميل.</p>
      )}
      {action.lastSuccess?.action === 'start' && job?.post.status === 'in_progress' && (
        <p className="alert alert--info" role="status">بدأ العمل، ولم يعد بإمكان العميل إلغاؤه.</p>
      )}
    </>
  )

  const back = { to: '/provider/jobs', label: 'أعمالي الجارية' }
  const heroTitle = job ? categoryName(job.post.category) : query.isSuccess ? 'العمل غير متاح' : 'تفاصيل العمل'

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={heroTitle}
        subtitle={job ? `${job.post.city}، ${job.post.area}` : 'تابع مراحل العمل وتواصل مع العميل.'}
        back={back}
        actions={isProvider ? <ChatPostLink postId={postId} /> : undefined}
      />

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض هذا العمل.</p>
        ) : query.isPending ? (
          <ContentSkeleton label="جارٍ تحميل العمل…" rows={2} />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, 'العمل')}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
          </EmptyState>
        ) : !job ? (
          // Same message for "never yours", "cancelled" and "completed": no private data, no oracle.
          <>
            {actionFeedback}
            <EmptyState icon={<BriefcaseIcon />} role="alert" title="هذا العمل لم يعد نشطًا، ربما ألغاه العميل أو أكمله.">
              <Link className="landing-button landing-button-navy" to="/provider/offers">عرض عروضي</Link>
            </EmptyState>
          </>
        ) : (
          <div className="app-stack">
            <section className="app-steps" aria-labelledby="job-steps-title">
              <h2 id="job-steps-title" className="app-steps-title">مراحل العمل</h2>
              <ol>
                {jobSteps.map((label, index) => {
                  const step = index + 1
                  const current = jobStageCopy[job.post.status].step
                  return (
                    <li key={label} data-done={step <= current} data-link-done={step < current} data-current={step === current}
                      aria-current={step === current ? 'step' : undefined}>
                      <span className="app-steps-dot">{stepIcons[index]}</span>
                      <span className="app-steps-label">{label}</span>
                    </li>
                  )
                })}
              </ol>
              <p className="app-steps-note">
                <strong>{jobStageCopy[job.post.status].description}</strong>{' '}
                الخطوة التالية: {jobStageCopy[job.post.status].nextStep}
              </p>
            </section>

            <div className="app-split">
              <div className="app-stack">
                <section className="app-card" aria-labelledby="job-details-title">
                  <h2 id="job-details-title" className="app-card-title"><BriefcaseIcon />تفاصيل العمل</h2>
                  <p className="app-bio">{job.post.description}</p>
                </section>
                <section className="app-card" aria-label="بيانات العمل">
                  <dl className="app-dl">
                    <div><dt>المرحلة</dt><dd>المرحلة {jobStageCopy[job.post.status].step} من 3: {jobStageCopy[job.post.status].label}</dd></div>
                    <div><dt>سعرك</dt><dd>{job.offeredPrice} <small className="app-muted">(الحد الأقصى للعميل {job.post.maxPrice})</small></dd></div>
                    <div><dt>الموعد</dt><dd>{job.post.timingType === 'scheduled' ? `مجدول في ${formatDateTime(job.post.scheduledAt)}` : 'بأسرع وقت'}</dd></div>
                    <div><dt>المنطقة</dt><dd>{job.post.city}، {job.post.area}</dd></div>
                  </dl>
                </section>
              </div>

              <aside className="app-stack app-sticky" aria-label="التواصل والإجراءات">
                <section className="app-card" aria-labelledby="job-contact-title">
                  <h2 id="job-contact-title" className="app-card-title"><PhoneIcon />بيانات تواصل العميل</h2>
                  {query.isFetching ? <p className="alert alert--loading" role="status">جارٍ التحقق من إمكانية التواصل…</p> : <ClientContactCard job={job} />}
                </section>

                <section className="app-card" aria-labelledby="job-actions-title">
                  <h2 id="job-actions-title" className="app-card-title"><CheckIcon />الإجراءات</h2>
                  <div className="app-stack">
                    {actionFeedback}
                    <DepartAction
                      job={job}
                      isSubmitting={action.isSubmitting || query.isFetching}
                      onDepart={() => action.submit({ job, action: 'depart' })}
                    />
                    <StartAction
                      job={job}
                      isSubmitting={action.isSubmitting || query.isFetching}
                      onStart={() => action.submit({ job, action: 'start' })}
                    />
                    {job.post.status === 'in_progress' && <p className="app-note">لا توجد خطوات أخرى عليك. سيُكمل العميل العمل ويقيّمه.</p>}
                    <RefreshButton busy={query.isFetching || action.isSubmitting} onClick={() => { void query.refetch() }} />
                  </div>
                </section>
              </aside>
            </div>
          </div>
        )}
      </PageBody>
    </>
  )
}
