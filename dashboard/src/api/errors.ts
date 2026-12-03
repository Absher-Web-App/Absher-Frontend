export interface ApiErrorDetail {
  field?: string
  message?: string
}

/** Normalised error for every failed API call (matches the unified error envelope). */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: ApiErrorDetail[]

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Builds an ApiError from an HTTP status and a response body shaped like `{ error: {...} }`. */
export function apiErrorFromResponse(status: number, body: unknown): ApiError {
  const envelope = isRecord(body) && isRecord(body.error) ? body.error : undefined
  const code = typeof envelope?.code === 'string' ? envelope.code : 'HTTP_ERROR'
  const message =
    typeof envelope?.message === 'string' ? envelope.message : `فشل الطلب (${status}).`
  const details: ApiErrorDetail[] = Array.isArray(envelope?.details)
    ? envelope.details.filter(isRecord).map((d) => ({
        field: typeof d.field === 'string' ? d.field : undefined,
        message: typeof d.message === 'string' ? d.message : undefined,
      }))
    : []
  return new ApiError(status, code, message, details)
}

export function getErrorMessage(error: unknown, fallback = 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.'): string {
  return isApiError(error) ? error.message : fallback
}

export function isUncertainWrite(error: unknown): boolean {
  return isApiError(error) && (
    error.code === 'NETWORK_ERROR' || error.code === 'UNCONFIRMED_WRITE' || error.status === 408 || error.status >= 500
  )
}

export function getWriteErrorMessage(error: unknown): string {
  return isUncertainWrite(error)
    ? 'تعذّر تأكيد نتيجة الإجراء. تحقّق من البيانات بعد تحديثها قبل المحاولة مجددًا.'
    : getErrorMessage(error)
}
