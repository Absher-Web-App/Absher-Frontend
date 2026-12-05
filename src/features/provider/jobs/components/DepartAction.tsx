import { useState } from 'react'
import { canPerformJobAction, onTheWayCancellationSplit } from '../jobs.rules'
import type { ActiveJob } from '../jobs.types'

interface Props {
  job: ActiveJob
  isSubmitting: boolean
  onDepart: () => void
}

export function DepartAction({ job, isSubmitting, onDepart }: Props) {
  const [confirming, setConfirming] = useState(false)
  if (!canPerformJobAction(job, 'depart')) return null

  const split = onTheWayCancellationSplit(job.offeredPrice)

  if (!confirming) {
    return (
      <button type="button" className="app-btn app-btn-lime app-btn-block" disabled={isSubmitting} onClick={() => setConfirming(true)}>
        انطلقت للعميل
      </button>
    )
  }

  return (
    <div className="app-confirm" role="group" aria-labelledby="depart-confirm-title">
      <p id="depart-confirm-title" className="app-confirm-title">تأكيد انطلاقك لهذا العمل</p>
      <ul className="app-confirm-points">
        <li>سيرى العميل أنك في الطريق إليه.</li>
        <li>
          إذا ألغى العميل بعد ذلك يُقسم المبلغ المحجوز ({job.offeredPrice}) مناصفة:
          تحصل على <strong>{split.providerPayout}</strong> ويُسترد للعميل {split.clientRefund}.
        </li>
        <li>قبل انطلاقك، أي إلغاء من العميل يُعيد له المبلغ كاملًا.</li>
        <li>لا تؤكد إلا بعد خروجك فعلًا؛ يُسجَّل الوقت وتراجع الإدارة حالات الانطلاق المبكر.</li>
      </ul>
      <div className="app-actions">
        <button type="button" className="app-btn app-btn-lime" disabled={isSubmitting} onClick={onDepart}>
          {isSubmitting ? 'جارٍ الحفظ…' : 'نعم، انطلقت'}
        </button>
        <button type="button" className="app-btn app-btn-ghost" disabled={isSubmitting} onClick={() => setConfirming(false)}>ليس بعد</button>
      </div>
    </div>
  )
}
