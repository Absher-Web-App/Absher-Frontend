type ApiErrorDetails =
  | { kind: 'http'; status: number; body: unknown; retryAfter: string | null }
  | { kind: 'network' | 'invalid-response' }

export class ApiError extends Error {
  readonly details: ApiErrorDetails

  constructor(message: string, details: ApiErrorDetails, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ApiError'
    this.details = details
  }
}
