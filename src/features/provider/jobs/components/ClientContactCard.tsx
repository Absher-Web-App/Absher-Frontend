import { HomeIcon, PhoneIcon } from '../../../../layouts/PageParts'
import { canSeeClientContact } from '../../offers/my-offers.api'
import { telHref } from '../contact-links'
import type { ActiveJob } from '../jobs.types'

export function ClientContactCard({ job }: { job: ActiveJob }) {
  // ActiveJob already implies this; checked again so the card can never leak by reuse.
  const contact = canSeeClientContact('accepted', job.post.status) ? job.clientContact : null

  if (!contact) {
    return <p className="alert alert--info" role="status">بيانات تواصل العميل غير متاحة. حدّث الصفحة أو راجع حالة العمل.</p>
  }

  const call = contact.phone ? telHref(contact.phone) : null
  return (
    <div className="app-contact">
      <div className="app-contact-row">
        <PhoneIcon />
        <span><small>رقم الهاتف</small><strong dir="ltr">{contact.phone ?? 'غير متوفر'}</strong></span>
        {call && <a className="app-btn app-btn-lime" href={call}>اتصال</a>}
      </div>
      <div className="app-contact-row">
        <HomeIcon />
        <span><small>العنوان</small><strong>{contact.exactAddress ?? 'غير متوفر'}</strong></span>
      </div>
      <p className="app-table-note">تظهر هذه البيانات فقط ما دام العمل نشطًا، وتُحذف عند إلغائه أو اكتماله وعند تسجيل خروجك.</p>
    </div>
  )
}
