import { retryAfterDeadline } from './retryAfter.ts'

type ApiErrorDetails =
  | { kind: 'http'; status: number; body: unknown; retryAfter: string | null }
  | { kind: 'network' | 'invalid-response' | 'timeout' }

export class ApiError extends Error {
  readonly details: ApiErrorDetails
  readonly retryAt: number | undefined

  constructor(message: string, details: ApiErrorDetails, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ApiError'
    this.details = details
    this.retryAt = details.kind === 'http' && details.status === 429 ? retryAfterDeadline(details.retryAfter) : undefined
  }
}
