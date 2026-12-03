import { useRef, useState, type FormEvent } from 'react'
import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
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
  const message = status === 400 ? 'Review your bio and try again.'
    : status === 403 ? 'You do not have permission to update this profile.'
    : status === 409 ? 'Your profile changed. Review the current profile before saving again.'
    : status === 429 ? 'Too many requests. Please try again later.'
    : 'The update could not be confirmed. Reload your profile before trying again.'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || changedRemotely || cooldown.blocked) return
    const result = profileUpdateSchema.safeParse({ bio })
    if (!result.success) { setValidation('Enter a valid bio.'); return }
    setValidation('')
    submitting.current = true
    try {
      await update.mutateAsync(result.data)
      setDraft(null)
    } catch { /* The mutation state renders the error without exposing server details. */ }
    finally { submitting.current = false }
  }

  return (
    <section aria-label="Your provider profile">
      <h2>{profile.displayName}</h2>
      {profile.photoUrl && failedPhoto !== profile.photoUrl ? (
        <img src={profile.photoUrl} alt={`Profile photo of ${profile.displayName}`} width={128} height={128} loading="lazy" decoding="async"
          referrerPolicy="no-referrer" onError={() => setFailedPhoto(profile.photoUrl)} />
      ) : <p>No profile photo</p>}
      <dl>
        <dt>City</dt><dd>{profile.city}</dd>
        <dt>Average rating</dt>
        <dd>{profile.completedJobsCount === 0 || profile.avgRating === null ? 'Not rated yet' : `${profile.avgRating} / 5`}</dd>
        <dt>Completed jobs</dt><dd>{profile.completedJobsCount}</dd>
      </dl>
      <form onSubmit={submit}>
        {changedRemotely && <p className="alert alert--warning" role="alert">Your saved bio changed. Current saved bio: {profile.bio || 'No bio'}. Reset the editor before saving again.</p>}
        <fieldset disabled={update.isPending || cooldown.blocked}>
          <legend>Edit bio</legend>
          <p><label htmlFor="provider-bio">Bio</label></p>
          <textarea id="provider-bio" name="bio" rows={5} value={bio}
            onChange={event => { setDraft({ value: event.target.value, base: draft ? draft.base : profile.bio }); setValidation(''); update.reset() }} />
          <p><button type="submit" disabled={changedRemotely}>{update.isPending ? 'Saving…' : 'Save bio'}</button>{' '}
            <button type="button" onClick={() => { setDraft(null); update.reset(); setValidation('') }}>Reset bio</button></p>
        </fieldset>
        {validation && <p className="alert alert--error" role="alert">{validation}</p>}
        {update.isError && <p className="alert alert--error" role="alert">{message}</p>}
        {cooldown.blocked && <p className="alert alert--warning" role="status">Try again in {cooldown.seconds} seconds.</p>}
        {update.isSuccess && <p className="alert alert--success" role="status">Bio saved.</p>}
      </form>
    </section>
  )
}
