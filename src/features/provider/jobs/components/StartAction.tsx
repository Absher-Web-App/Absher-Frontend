import { useState } from 'react'
import { useLang } from '../../../../shared/i18n/i18n'
import { canPerformJobAction } from '../jobs.rules'
import type { ActiveJob } from '../jobs.types'

interface Props {
  job: ActiveJob
  isSubmitting: boolean
  onStart: () => void
}

export function StartAction({ job, isSubmitting, onStart }: Props) {
  const { tr } = useLang()
  const [confirming, setConfirming] = useState(false)
  if (!canPerformJobAction(job, 'start')) return null

  if (!confirming) {
    return (
      <button type="button" className="app-btn app-btn-lime app-btn-block" disabled={isSubmitting} onClick={() => setConfirming(true)}>
        {tr('بدء العمل', 'Start job')}
      </button>
    )
  }

  return (
    <div className="app-confirm" role="group" aria-labelledby="start-confirm-title">
      <p id="start-confirm-title" className="app-confirm-title">{tr('تأكيد البدء بالعمل', 'Confirm you are starting the job')}</p>
      <ul className="app-confirm-points">
        <li>{tr('سيرى العميل أن العمل قيد التنفيذ.', 'The client will see that the job is in progress.')}</li>
        <li>{tr('بعد ذلك لا يمكن للعميل إلغاء العمل.', 'After that, the client can no longer cancel the job.')}</li>
        <li>{tr('يُحوَّل لك المبلغ المحجوز', 'The held amount')} (<span dir="ltr">{job.offeredPrice}</span>) {tr('عندما يؤكد العميل إتمام العمل.', 'is released to you when the client confirms the job is done.')}</li>
        <li>{tr('لا تؤكد إلا بعد وصولك وبدئك بالعمل؛ يُسجَّل وقت البدء.', 'Only confirm once you have arrived and started. The start time is recorded.')}</li>
      </ul>
      <div className="app-actions">
        <button type="button" className="app-btn app-btn-lime" disabled={isSubmitting} onClick={onStart}>
          {isSubmitting ? tr('جارٍ الحفظ…', 'Saving…') : tr('نعم، ابدأ العمل', 'Yes, start the job')}
        </button>
        <button type="button" className="app-btn app-btn-ghost" disabled={isSubmitting} onClick={() => setConfirming(false)}>{tr('ليس بعد', 'Not yet')}</button>
      </div>
    </div>
  )
}
