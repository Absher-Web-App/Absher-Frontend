import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { useLang } from '../../../shared/i18n/i18n'
import { PinIcon } from '../../client/home/RequestCard'
import { StarIcon } from '../../landing/components/LandingIcons'
import { BriefcaseIcon, Stars, StatTile, UserIcon } from '../../../layouts/PageParts'
import type { ProviderProfile } from './profile.types'
import { profileUpdateSchema } from './profile.schema'
import { useUpdateProviderProfile } from './profile.mutations'

export function ProfileEditor({ accountId, profile }: { accountId: string; profile: ProviderProfile }) {
  const { tr } = useLang()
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
  const message = status === 400 ? tr('راجع النبذة وحاول مجددًا.', 'Review your bio and try again.')
    : status === 403 ? tr('لا تملك صلاحية تعديل هذا الملف.', 'You do not have permission to edit this profile.')
    : status === 409 ? tr('تغيّر ملفك. راجع الملف الحالي قبل الحفظ مجددًا.', 'Your profile changed. Review the current profile before saving again.')
    : status === 429 ? tr('طلبات كثيرة. حاول لاحقًا.', 'Too many requests. Try again later.')
    : tr('تعذّر تأكيد التحديث. أعد تحميل ملفك قبل المحاولة مجددًا.', 'The update could not be confirmed. Reload your profile before trying again.')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || changedRemotely || cooldown.blocked) return
    const result = profileUpdateSchema.safeParse({ bio })
    if (!result.success) { setValidation(tr('أدخل نبذة صالحة.', 'Enter a valid bio.')); return }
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
    <section aria-label={tr('ملفك كمزوّد خدمة', 'Your provider profile')}>
      <div className="app-profile">
        <span className="app-avatar">
          {showPhoto ? (
            <img src={profile.photoUrl!} alt={tr(`صورة ${profile.displayName}`, `Photo of ${profile.displayName}`)} width={128} height={128} loading="lazy" decoding="async"
              referrerPolicy="no-referrer" onError={() => setFailedPhoto(profile.photoUrl)} />
          ) : profile.displayName.trim().charAt(0)}
        </span>
        <h2 className="app-profile-name">{profile.displayName}</h2>
        <div className="app-profile-meta">
          <span><PinIcon />{profile.city}</span>
          {rated && <span><Stars rating={profile.avgRating!} /> <span dir="ltr">{profile.avgRating} / 5</span></span>}
        </div>
        {!showPhoto && <p className="app-profile-photo-note">{tr('لا توجد صورة شخصية', 'No profile photo')}</p>}
      </div>

      <div className="app-stat-grid">
        <StatTile icon={<StarIcon filled />} tone="amber" label={tr('متوسط التقييم', 'Average rating')} value={rated ? `${profile.avgRating} / 5` : tr('بلا تقييم بعد', 'No ratings yet')} />
        <StatTile icon={<BriefcaseIcon />} tone="lime" label={tr('المهام المنجزة', 'Jobs completed')} value={profile.completedJobsCount} />
        <StatTile icon={<PinIcon />} tone="sky" label={tr('المدينة', 'City')} value={profile.city} />
      </div>

      <form className="app-card" onSubmit={submit} aria-labelledby="provider-bio-title">
        <h3 id="provider-bio-title" className="app-card-title"><UserIcon />{tr('نبذتك التعريفية', 'Your bio')}</h3>
        {changedRemotely && <p className="alert alert--warning" role="alert">{tr(
          `تغيّرت نبذتك المحفوظة. النبذة المحفوظة حاليًا: ${profile.bio || 'لا توجد نبذة'}. أعد ضبط المحرر قبل الحفظ مجددًا.`,
          `Your saved bio changed. Current saved bio: ${profile.bio || 'No bio'}. Reset the editor before saving again.`,
        )}</p>}
        <fieldset className="app-stack" disabled={update.isPending || cooldown.blocked} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
          <label className="app-field" htmlFor="provider-bio">
            {tr('النبذة', 'Bio')}
            <span className="app-field-hint">{tr('عرّف العملاء بخبرتك والخدمات التي تقدّمها؛ تظهر هذه النبذة مع عروضك.', 'Tell clients about your experience and the services you offer. This bio appears with your offers.')}</span>
          </label>
          <textarea id="provider-bio" name="bio" rows={6} value={bio}
            onChange={event => { setDraft({ value: event.target.value, base: draft ? draft.base : profile.bio }); setValidation(''); update.reset() }} />
          <div className="app-actions">
            <button type="submit" className="app-btn app-btn-lime" disabled={changedRemotely}>{update.isPending ? tr('جارٍ الحفظ…', 'Saving…') : tr('حفظ النبذة', 'Save bio')}</button>
            <button type="button" className="app-btn app-btn-ghost" onClick={() => { setDraft(null); update.reset(); setValidation('') }}>{tr('إعادة ضبط', 'Reset')}</button>
          </div>
        </fieldset>
        {validation && <p className="alert alert--error" role="alert">{validation}</p>}
        {update.isError && <p className="alert alert--error" role="alert">{message}</p>}
        {cooldown.blocked && <p className="alert alert--warning" role="status">{tr(`حاول مجددًا بعد ${cooldown.seconds} ثانية.`, `Try again in ${cooldown.seconds} seconds.`)}</p>}
        {update.isSuccess && <p className="alert alert--success" role="status">{tr('تم حفظ النبذة.', 'Bio saved.')}</p>}
      </form>
    </section>
  )
}
