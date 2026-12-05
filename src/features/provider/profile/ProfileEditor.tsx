import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { PinIcon } from '../../client/home/RequestCard'
import { StarIcon } from '../../landing/components/LandingIcons'
import { BriefcaseIcon, Stars, StatTile, UserIcon } from '../../../layouts/PageParts'
import type { ProviderProfile } from './profile.types'
import { profileUpdateSchema } from './profile.schema'
import { useUpdateProviderProfile } from './profile.mutations'

export function ProfileEditor({ accountId, profile }: { accountId: string; profile: ProviderProfile }) {
  const update = useUpdateProviderProfile(accountId, profile.id)
  const [draft, setDraft] = useState<{ value: string; base: string | null } | null>(null)
  const bio = draft?.value ?? profile.bio ?? ''
  const changedRemotely = draft !== null && draft.base !== profile.bio
  const cooldown = useRetryAfter(update.error)
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null)
  const submitting = useRef(false)
  const [validation, setValidation] = useState('')
  const error = update.error
  const status = error instanceof ApiError && error.details.kind === 'http' ? error.details.status : undefined
  const message = status === 400 ? 'راجع النبذة وحاول مجددًا.'
    : status === 403 ? 'لا تملك صلاحية تعديل هذا الملف.'
    : status === 409 ? 'تغيّر ملفك. راجع الملف الحالي قبل الحفظ مجددًا.'
    : status === 429 ? 'طلبات كثيرة. حاول لاحقًا.'
    : 'تعذّر تأكيد التحديث. أعد تحميل ملفك قبل المحاولة مجددًا.'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || changedRemotely || cooldown.blocked) return
    const result = profileUpdateSchema.safeParse({ bio })
    if (!result.success) { setValidation('أدخل نبذة صالحة.'); return }
    setValidation('')
    submitting.current = true
    try {
      await update.mutateAsync(result.data)
      setDraft(null)
    } catch { /* The mutation state renders the error without exposing server details. */ }
    finally { submitting.current = false }
  }

  const rated = profile.completedJobsCount > 0 && profile.avgRating !== null
  const showPhoto = profile.photoUrl && failedPhoto !== profile.photoUrl

  return (
    <section aria-label="ملفك كمزوّد خدمة">
      <div className="app-profile">
        <span className="app-avatar">
          {showPhoto ? (
            <img src={profile.photoUrl!} alt={`صورة ${profile.displayName}`} width={128} height={128} loading="lazy" decoding="async"
              referrerPolicy="no-referrer" onError={() => setFailedPhoto(profile.photoUrl)} />
          ) : profile.displayName.trim().charAt(0)}
        </span>
        <h2 className="app-profile-name">{profile.displayName}</h2>
        <div className="app-profile-meta">
          <span><PinIcon />{profile.city}</span>
          {rated && <span><Stars rating={profile.avgRating!} /> {profile.avgRating} / 5</span>}
        </div>
        {!showPhoto && <p className="app-profile-photo-note">لا توجد صورة شخصية</p>}
      </div>

      <div className="app-stat-grid">
        <StatTile icon={<StarIcon filled />} tone="amber" label="متوسط التقييم" value={rated ? `${profile.avgRating} / 5` : 'بلا تقييم بعد'} />
        <StatTile icon={<BriefcaseIcon />} tone="lime" label="المهام المنجزة" value={profile.completedJobsCount} />
        <StatTile icon={<PinIcon />} tone="sky" label="المدينة" value={profile.city} />
      </div>

      <form className="app-card" onSubmit={submit} aria-labelledby="provider-bio-title">
        <h3 id="provider-bio-title" className="app-card-title"><UserIcon />نبذتك التعريفية</h3>
        {changedRemotely && <p className="alert alert--warning" role="alert">تغيّرت نبذتك المحفوظة. النبذة المحفوظة حاليًا: {profile.bio || 'لا توجد نبذة'}. أعد ضبط المحرر قبل الحفظ مجددًا.</p>}
        <fieldset className="app-stack" disabled={update.isPending || cooldown.blocked} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
          <label className="app-field" htmlFor="provider-bio">
            النبذة
            <span className="app-field-hint">عرّف العملاء بخبرتك والخدمات التي تقدّمها؛ تظهر هذه النبذة مع عروضك.</span>
          </label>
          <textarea id="provider-bio" name="bio" rows={6} value={bio}
            onChange={event => { setDraft({ value: event.target.value, base: draft ? draft.base : profile.bio }); setValidation(''); update.reset() }} />
          <div className="app-actions">
            <button type="submit" className="app-btn app-btn-lime" disabled={changedRemotely}>{update.isPending ? 'جارٍ الحفظ…' : 'حفظ النبذة'}</button>
            <button type="button" className="app-btn app-btn-ghost" onClick={() => { setDraft(null); update.reset(); setValidation('') }}>إعادة ضبط</button>
          </div>
        </fieldset>
        {validation && <p className="alert alert--error" role="alert">{validation}</p>}
        {update.isError && <p className="alert alert--error" role="alert">{message}</p>}
        {cooldown.blocked && <p className="alert alert--warning" role="status">حاول مجددًا بعد {cooldown.seconds} ثانية.</p>}
        {update.isSuccess && <p className="alert alert--success" role="status">تم حفظ النبذة.</p>}
      </form>
    </section>
  )
}
