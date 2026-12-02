import { ApiError, isApiError } from './errors'

export interface FallbackOptions {
  /** Use mock data for a 404 only on known collection routes. Never use this for resource-detail or mutation routes. */
  fallbackOn404?: boolean
}

const RETRYABLE_BACKEND_STATUSES = new Set([408, 502, 503, 504])

/**
 * Real data is always attempted first. Mock data is used only for reachability
 * failures or explicitly whitelisted collection-route 404s. Authentication,
 * validation, business, 404 resource, and 500 errors are returned unchanged.
 */
export async function realOrMock<T>(
  realRequest: () => Promise<T>,
  mockRequest: () => T | Promise<T>,
  options: FallbackOptions = {},
): Promise<T> {
  try {
    return await realRequest()
  } catch (error: unknown) {
    if (!isApiError(error)) throw error

    const canUseMock =
      error.status === 0 ||
      RETRYABLE_BACKEND_STATUSES.has(error.status) ||
      (error.status === 404 && options.fallbackOn404 === true)

    if (error.status === 500) {
      // 500 responses are server bugs, not assumed endpoint-unavailable state.
      console.error('Backend returned a server error; mock fallback was not used.', error)
      throw error
    }

    if (canUseMock) {
      console.warn(`Using dashboard mock data (API error ${error.status}: ${error.code}).`)
      return await mockRequest()
    }

    throw error
  }
}

export function isMockFallbackError(error: unknown): error is ApiError {
  return isApiError(error) && error.status === 0
}
