import { useState } from 'react'
import { useLang } from '../../../../shared/i18n/i18n'
import { canPerformJobAction, onTheWayCancellationSplit } from '../jobs.rules'
import type { ActiveJob } from '../jobs.types'

interface Props {
  job: ActiveJob
  isSubmitting: boolean
  onDepart: () => void
}

export function DepartAction({ job, isSubmitting, onDepart }: Props) {
  const { tr } = useLang()
  const [confirming, setConfirming] = useState(false)
  if (!canPerformJobAction(job, 'depart')) return null

  const split = onTheWayCancellationSplit(job.offeredPrice)

  if (!confirming) {
    return (
      <button type="button" className="app-btn app-btn-lime app-btn-block" disabled={isSubmitting} onClick={() => setConfirming(true)}>
        {tr('انطلقت للعميل', "I'm on my way")}
      </button>
    )
  }

  return (
    <div className="app-confirm" role="group" aria-labelledby="depart-confirm-title">
      <p id="depart-confirm-title" className="app-confirm-title">{tr('تأكيد انطلاقك لهذا العمل', 'Confirm you have set off')}</p>
      <ul className="app-confirm-points">
        <li>{tr('سيرى العميل أنك في الطريق إليه.', 'The client will see that you are on your way.')}</li>
        {tr(
          <li>
            إذا ألغى العميل بعد ذلك يُقسم المبلغ المحجوز (<span dir="ltr">{job.offeredPrice}</span>) مناصفة:
            تحصل على <strong>{split.providerPayout}</strong> ويُسترد للعميل {split.clientRefund}.
          </li>,
          <li>
            If the client cancels after that, the held amount (<span dir="ltr">{job.offeredPrice}</span>) is split 50/50:
            you get <strong>{split.providerPayout}</strong> and the client is refunded {split.clientRefund}.
          </li>,
        )}
        <li>{tr('قبل انطلاقك، أي إلغاء من العميل يُعيد له المبلغ كاملًا.', 'Until you set off, any cancellation by the client refunds them in full.')}</li>
        <li>{tr('لا تؤكد إلا بعد خروجك فعلًا؛ يُسجَّل الوقت وتراجع الإدارة حالات الانطلاق المبكر.', 'Only confirm once you have actually left. The time is recorded, and early departures are reviewed.')}</li>
      </ul>
      <div className="app-actions">
        <button type="button" className="app-btn app-btn-lime" disabled={isSubmitting} onClick={onDepart}>
          {isSubmitting ? tr('جارٍ الحفظ…', 'Saving…') : tr('نعم، انطلقت', "Yes, I've left")}
        </button>
        <button type="button" className="app-btn app-btn-ghost" disabled={isSubmitting} onClick={() => setConfirming(false)}>{tr('ليس بعد', 'Not yet')}</button>
      </div>
    </div>
  )
}
