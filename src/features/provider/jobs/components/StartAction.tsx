import { useState } from 'react'
import { canPerformJobAction } from '../jobs.rules'
import type { ActiveJob } from '../jobs.types'

interface Props {
  job: ActiveJob
  isSubmitting: boolean
  onStart: () => void
}

export function StartAction({ job, isSubmitting, onStart }: Props) {
  const [confirming, setConfirming] = useState(false)
  if (!canPerformJobAction(job, 'start')) return null

  if (!confirming) {
    return (
      <button type="button" className="app-btn app-btn-lime app-btn-block" disabled={isSubmitting} onClick={() => setConfirming(true)}>
        بدء العمل
      </button>
    )
  }

  return (
    <div className="app-confirm" role="group" aria-labelledby="start-confirm-title">
      <p id="start-confirm-title" className="app-confirm-title">تأكيد البدء بالعمل</p>
      <ul className="app-confirm-points">
        <li>سيرى العميل أن العمل قيد التنفيذ.</li>
        <li>بعد ذلك لا يمكن للعميل إلغاء العمل.</li>
        <li>يُحوَّل لك المبلغ المحجوز ({job.offeredPrice}) عندما يؤكد العميل إتمام العمل.</li>
        <li>لا تؤكد إلا بعد وصولك وبدئك بالعمل؛ يُسجَّل وقت البدء.</li>
      </ul>
      <div className="app-actions">
        <button type="button" className="app-btn app-btn-lime" disabled={isSubmitting} onClick={onStart}>
          {isSubmitting ? 'جارٍ الحفظ…' : 'نعم، ابدأ العمل'}
        </button>
        <button type="button" className="app-btn app-btn-ghost" disabled={isSubmitting} onClick={() => setConfirming(false)}>ليس بعد</button>
      </div>
    </div>
  )
}
