import { Link, useParams } from 'react-router'
import { useSession } from '../../app/providers/session'
import { ChatPostLink } from '../../features/chat/components/ChatLinks'
import { describeLoadError } from '../../features/provider/dashboard/dashboard.summary'
import { ClientContactCard } from '../../features/provider/jobs/components/ClientContactCard'
import { DepartAction } from '../../features/provider/jobs/components/DepartAction'
import { StartAction } from '../../features/provider/jobs/components/StartAction'
import { useJobAction } from '../../features/provider/jobs/job-actions.mutations'
import { useActiveJob } from '../../features/provider/jobs/jobs.queries'
import { jobStageInfo } from '../../features/provider/jobs/jobs.rules'
import { jobActionSource, myOffersSource } from '../../features/provider/providerSources'
import { ContentSkeleton } from '../../shared/ui/Skeleton'

export function ActiveJobDetailsPage() {
  const { postId = '' } = useParams()
  const session = useSession()
  const query = useActiveJob(postId, myOffersSource)
  // Page-level, so a conflict message survives the job disappearing after refetch.
  const action = useJobAction(jobActionSource)
  const isProvider = session.status === 'authenticated' && session.user.role === 'provider'
  const job = query.data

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

  return (
    <section>
      <p><Link to="/provider/jobs">→ أعمالي الجارية</Link></p>
      {isProvider && <ChatPostLink postId={postId} />}

      {!isProvider ? (
        <p className="alert alert--warning" role="alert">سجّل الدخول كمزوّد خدمة لعرض هذا العمل.</p>
      ) : query.isPending ? (
        <ContentSkeleton label="جارٍ تحميل العمل…" rows={2} />
      ) : query.isError ? (
        <div className="alert alert--error" role="alert">
          <p>{describeLoadError(query.error, 'job')}</p>
          <button type="button" onClick={() => { void query.refetch() }}>إعادة المحاولة</button>
        </div>
      ) : !job ? (
        // Same message for "never yours", "cancelled" and "completed": no private data, no oracle.
        <div>
          {actionFeedback}
          <h1>العمل غير متاح</h1>
          <p className="alert alert--warning" role="alert">هذا العمل لم يعد نشطًا، ربما ألغاه العميل أو أكمله.</p>
          <p><Link to="/provider/offers">عرض عروضي ←</Link></p>
        </div>
      ) : (
        <>
          <h1>{job.post.category.nameEn}</h1>
          <p>{job.post.description}</p>
          <dl>
            <dt>المرحلة</dt>
            <dd>المرحلة {jobStageInfo[job.post.status].step}/3: <strong>{jobStageInfo[job.post.status].label}</strong></dd>
            <dd>{jobStageInfo[job.post.status].description}</dd>
            <dt>الخطوة التالية</dt>
            <dd>{jobStageInfo[job.post.status].nextStep}</dd>
            <dt>سعرك</dt>
            <dd>{job.offeredPrice} (الحد الأقصى للعميل {job.post.maxPrice})</dd>
            <dt>الموعد</dt>
            <dd>{job.post.timingType === 'scheduled' ? `مجدول في ${job.post.scheduledAt}` : 'بأسرع وقت'}</dd>
            <dt>المنطقة</dt>
            <dd>{job.post.city}, {job.post.area}</dd>
          </dl>

          <h2>بيانات تواصل العميل</h2>
          {query.isFetching ? <p className="alert alert--loading" role="status">جارٍ التحقق من إمكانية التواصل…</p> : <ClientContactCard job={job} />}

          <h2>الإجراءات</h2>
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
          {job.post.status === 'in_progress' && <p>لا توجد خطوات أخرى عليك. سيُكمل العميل العمل ويقيّمه.</p>}
          <p>
            <button type="button" disabled={query.isFetching || action.isSubmitting} onClick={() => { void query.refetch() }}>تحديث</button>
            {query.isFetching ? ' جارٍ التحديث…' : ''}
          </p>
        </>
      )}
    </section>
  )
}
