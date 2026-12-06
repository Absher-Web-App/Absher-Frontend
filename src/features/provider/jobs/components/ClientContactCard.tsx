import { HomeIcon, PhoneIcon } from '../../../../layouts/PageParts'
import { useLang } from '../../../../shared/i18n/i18n'
import { canSeeClientContact } from '../../offers/my-offers.api'
import { telHref } from '../contact-links'
import type { ActiveJob } from '../jobs.types'

export function ClientContactCard({ job }: { job: ActiveJob }) {
  const { tr } = useLang()
  // ActiveJob already implies this; checked again so the card can never leak by reuse.
  const contact = canSeeClientContact('accepted', job.post.status) ? job.clientContact : null

  if (!contact) {
    return <p className="alert alert--info" role="status">{tr('بيانات تواصل العميل غير متاحة. حدّث الصفحة أو راجع حالة العمل.', 'Client contact details are unavailable. Refresh the page or check the job status.')}</p>
  }

  const call = contact.phone ? telHref(contact.phone) : null
  const mapUrl = contact.latitude != null && contact.longitude != null
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${contact.latitude},${contact.longitude}`)}`
    : null
  return (
    <div className="app-contact">
      <div className="app-contact-row">
        <PhoneIcon />
        <span><small>{tr('رقم الهاتف', 'Phone number')}</small>{contact.phone ? <strong dir="ltr">{contact.phone}</strong> : <strong>{tr('غير متوفر', 'Not available')}</strong>}</span>
        {call && <a className="app-btn app-btn-lime" href={call}>{tr('اتصال', 'Call')}</a>}
      </div>
      <div className="app-contact-row app-contact-address">
        <HomeIcon />
        <span><small>{tr('العنوان', 'Address')}</small><strong dir="auto">{contact.exactAddress ?? tr('غير متوفر', 'Not available')}</strong></span>
        {mapUrl && <a className="app-btn app-btn-ghost" href={mapUrl} target="_blank" rel="noreferrer">{tr('فتح في خرائط Google', 'Open in Google Maps')}</a>}
      </div>
      <p className="app-table-note">{tr('تظهر هذه البيانات فقط ما دام العمل نشطًا، وتُحذف عند إلغائه أو اكتماله وعند تسجيل خروجك.', 'These details are shown only while the job is active. They are removed when it is cancelled or completed, and when you sign out.')}</p>
    </div>
  )
}
