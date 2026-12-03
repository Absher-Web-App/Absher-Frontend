import { ApiError } from '../../../shared/api/apiError'
import { useRetryAfter } from '../../../shared/api/useRetryAfter'

export function ProviderQueryError({ error, retry, pending = false }: { error: unknown; retry?: () => void; pending?: boolean }) {
  const cooldown = useRetryAfter(error)
  const status = error instanceof ApiError && error.details.kind === 'http' ? error.details.status : undefined
  const message = status === 403 ? 'You do not have permission to access this information.'
    : status === 404 ? 'This information is no longer available.'
    : status === 429 ? 'Too many requests. Please try again later.'
    : 'Could not load this information. Please try again.'
  return (
    <div>
      <p className="alert alert--error" role="alert">{message}</p>
      {cooldown.blocked && <p className="alert alert--warning" role="status">Try again in {cooldown.seconds} seconds.</p>}
      {retry && <button type="button" disabled={pending || cooldown.blocked} onClick={() => { if (!cooldown.blocked) retry() }}>{pending ? 'Retrying…' : 'Try again'}</button>}
    </div>
  )
}
