import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'
import { useLang } from '../../../shared/i18n/i18n'

export function ProviderQueryError({ error, retry, pending = false }: { error: unknown; retry?: () => void; pending?: boolean }) {
  const { tr } = useLang()
  const cooldown = useRetryAfter(error)
  const status = error instanceof ApiError && error.details.kind === 'http' ? error.details.status : undefined
  const message = status === 403 ? tr('لا تملك صلاحية الوصول إلى هذه المعلومات.', 'You do not have permission to access this information.')
    : status === 404 ? tr('لم تعد هذه المعلومات متاحة.', 'This information is no longer available.')
    : status === 429 ? tr('طلبات كثيرة. حاول مجددًا لاحقًا.', 'Too many requests. Please try again later.')
    : tr('تعذّر تحميل هذه المعلومات. حاول مجددًا.', 'Could not load this information. Please try again.')
  return (
    <div>
      <p className="alert alert--error" role="alert">{message}</p>
      {cooldown.blocked && <p className="alert alert--warning" role="status">{tr(`حاول مجددًا بعد ${cooldown.seconds} ثانية.`, `Try again in ${cooldown.seconds} seconds.`)}</p>}
      {retry && <button type="button" disabled={pending || cooldown.blocked} onClick={() => { if (!cooldown.blocked) retry() }}>{pending ? tr('جارٍ إعادة المحاولة…', 'Retrying…') : tr('إعادة المحاولة', 'Try again')}</button>}
    </div>
  )
}
