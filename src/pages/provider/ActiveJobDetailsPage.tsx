import { Link, useParams } from 'react-router'
import { useSession } from '../../app/providers/session'
import { PostChat, PostChatJump } from '../../features/chat/components/ChatLinks'
import { useCategoryName } from '../../features/categories/useCategoryName'
import { ClientContactCard } from '../../features/provider/jobs/components/ClientContactCard'
import { DepartAction } from '../../features/provider/jobs/components/DepartAction'
import { StartAction } from '../../features/provider/jobs/components/StartAction'
import { useJobAction } from '../../features/provider/jobs/job-actions.mutations'
import { useActiveJob } from '../../features/provider/jobs/jobs.queries'
import { formatDateTime, jobStageCopy, jobSteps, loadErrorMessage } from '../../features/provider/providerLabels'
import { jobActionSource, myOffersSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'
import { useLang } from '../../shared/i18n/i18n'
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
  const { tr, t } = useLang()

  const actionFeedback = (
    <>
      {action.error && <p className="alert alert--error" role="alert">{action.error.message}</p>}
      {action.lastSuccess?.action === 'depart' && job?.post.status === 'on_the_way' && (
        <p className="alert alert--success" role="status">{tr('تم تسجيلك في الطريق إلى العميل.', 'You are now marked as on your way to the client.')}</p>
      )}
      {action.lastSuccess?.action === 'start' && job?.post.status === 'in_progress' && (
        <p className="alert alert--info" role="status">{tr('بدأ العمل، ولم يعد بإمكان العميل إلغاؤه.', 'The job has started. The client can no longer cancel it.')}</p>
      )}
    </>
  )

  const back = { to: '/provider/jobs', label: tr('أعمالي الجارية', 'My active jobs') }
  const heroTitle = job ? categoryName(job.post.category) : query.isSuccess ? tr('العمل غير متاح', 'Job unavailable') : tr('تفاصيل العمل', 'Job details')

  return (
    <>
      <PageHero
        image={heroImages.provider}
        title={heroTitle}
        subtitle={job ? `${job.post.city}${tr('، ', ', ')}${job.post.area}` : tr('تابع مراحل العمل وتواصل مع العميل.', 'Follow the job stages and contact the client.')}
        back={back}
        actions={isProvider ? <PostChatJump postId={postId} /> : undefined}
      />

      <PageBody>
        {!isProvider ? (
          <p className="alert alert--warning" role="alert">{tr('سجّل الدخول كمزوّد خدمة لعرض هذا العمل.', 'Sign in as a service provider to view this job.')}</p>
        ) : query.isPending ? (
          <ContentSkeleton label={tr('جارٍ تحميل العمل…', 'Loading the job…')} rows={2} />
        ) : query.isError ? (
          <EmptyState role="alert" title={loadErrorMessage(query.error, { ar: 'العمل', en: 'this job' })}>
            <button type="button" className="landing-button landing-button-navy" onClick={() => { void query.refetch() }}>{tr('إعادة المحاولة', 'Try again')}</button>
          </EmptyState>
        ) : !job ? (
          // Same message for "never yours", "cancelled" and "completed": no private data, no oracle.
          <>
            {actionFeedback}
            <EmptyState icon={<BriefcaseIcon />} role="alert" title={tr('هذا العمل لم يعد نشطًا، ربما ألغاه العميل أو أكمله.', 'This job is no longer active. The client may have cancelled or completed it.')}>
              <Link className="landing-button landing-button-navy" to="/provider/offers">{tr('عرض عروضي', 'View my offers')}</Link>
            </EmptyState>
          </>
        ) : (
          <div className="app-stack">
            <section className="app-steps" aria-labelledby="job-steps-title">
              <h2 id="job-steps-title" className="app-steps-title">{tr('مراحل العمل', 'Job stages')}</h2>
              <ol>
                {jobSteps.map((label, index) => {
                  const step = index + 1
                  const current = jobStageCopy[job.post.status].step
                  return (
                    <li key={label.en} data-done={step <= current} data-link-done={step < current} data-current={step === current}
                      aria-current={step === current ? 'step' : undefined}>
                      <span className="app-steps-dot">{stepIcons[index]}</span>
                      <span className="app-steps-label">{t(label)}</span>
                    </li>
                  )
                })}
              </ol>
              <p className="app-steps-note">
                <strong>{t(jobStageCopy[job.post.status].description)}</strong>{' '}
                {tr('الخطوة التالية:', 'Next step:')} {t(jobStageCopy[job.post.status].nextStep)}
              </p>
            </section>

            <div className="app-split">
              <div className="app-stack">
                <section className="app-card" aria-labelledby="job-details-title">
                  <h2 id="job-details-title" className="app-card-title"><BriefcaseIcon />{tr('تفاصيل العمل', 'Job details')}</h2>
                  <p className="app-bio">{job.post.description}</p>
                </section>
                <section className="app-card" aria-label={tr('بيانات العمل', 'Job information')}>
                  <dl className="app-dl">
                    <div><dt>{tr('المرحلة', 'Stage')}</dt><dd>{tr(`المرحلة ${jobStageCopy[job.post.status].step} من 3`, `Stage ${jobStageCopy[job.post.status].step} of 3`)}: {t(jobStageCopy[job.post.status].label)}</dd></div>
                    <div><dt>{tr('سعرك', 'Your price')}</dt><dd><span dir="ltr">{job.offeredPrice}</span> <small className="app-muted">({tr('الحد الأقصى للعميل', "Client's maximum")} <span dir="ltr">{job.post.maxPrice}</span>)</small></dd></div>
                    <div><dt>{tr('الموعد', 'Timing')}</dt><dd>{job.post.timingType === 'scheduled' ? tr(`مجدول في ${formatDateTime(job.post.scheduledAt)}`, `Scheduled for ${formatDateTime(job.post.scheduledAt)}`) : tr('بأسرع وقت', 'As soon as possible')}</dd></div>
                    <div><dt>{tr('المنطقة', 'Area')}</dt><dd>{job.post.city}{tr('، ', ', ')}{job.post.area}</dd></div>
                  </dl>
                </section>
              </div>

              <aside className="app-stack app-sticky" aria-label={tr('التواصل والإجراءات', 'Contact and actions')}>
                <section className="app-card" aria-labelledby="job-contact-title">
                  <h2 id="job-contact-title" className="app-card-title"><PhoneIcon />{tr('بيانات تواصل العميل', 'Client contact details')}</h2>
                  {query.isFetching ? <p className="alert alert--loading" role="status">{tr('جارٍ التحقق من إمكانية التواصل…', 'Checking contact availability…')}</p> : <ClientContactCard job={job} />}
                </section>

                <section className="app-card" aria-labelledby="job-actions-title">
                  <h2 id="job-actions-title" className="app-card-title"><CheckIcon />{tr('الإجراءات', 'Actions')}</h2>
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
                    {job.post.status === 'in_progress' && <p className="app-note">{tr('لا توجد خطوات أخرى عليك. سيُكمل العميل العمل ويقيّمه.', 'Nothing else is needed from you. The client will complete and rate the job.')}</p>}
                    <RefreshButton busy={query.isFetching || action.isSubmitting} label={tr('تحديث', 'Refresh')} onClick={() => { void query.refetch() }} />
                  </div>
                </section>
              </aside>
            </div>

            <PostChat postId={postId} />
          </div>
        )}
      </PageBody>
    </>
  )
}
