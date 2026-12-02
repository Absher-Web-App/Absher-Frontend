import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import { ApiError, apiErrorFromResponse } from './errors'
import { clearAccessToken, getAccessToken, setAccessToken } from './tokenStore'
import type { AccessTokenResponse } from './types'
import { realOrMock } from './fallback'

import { mockRefreshResponse } from './mocks/authMockData'

const baseURL = import.meta.env.VITE_API_BASE_URL
if (!baseURL) {
  console.error('VITE_API_BASE_URL is not set. Copy .env.example to .env and restart the dev server.')
}

/** Single API client. `withCredentials` lets the browser send/receive the HttpOnly refresh cookie. */
export const apiClient = axios.create({ baseURL, withCredentials: true })

/** Auth routes that must not carry a Bearer header. */
const NO_BEARER_PATHS = ['/auth/login', '/auth/refresh', '/auth/register']
/** Auth routes whose 401 must never trigger a refresh (prevents loops / pointless refreshes). */
const NO_REFRESH_PATHS = [...NO_BEARER_PATHS, '/auth/logout']

function matches(url: string | undefined, paths: string[]): boolean {
  return paths.some((path) => (url ?? '').startsWith(path))
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean }

// ---- Session-expired notification (set by AuthProvider) ----
let sessionExpiredHandler: (() => void) | null = null
export function setSessionExpiredHandler(handler: (() => void) | null): void {
  sessionExpiredHandler = handler
}

// ---- Single-flight refresh mutex ----
// The refresh cookie rotates on every call, so parallel 401s must share ONE refresh request.
let refreshPromise: Promise<string> | null = null

export function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise
  const request = realOrMock(
    async () => {
      const { data } = await apiClient.post<AccessTokenResponse>('/auth/refresh', undefined, { timeout: 8000 })
      setAccessToken(data.accessToken)
      return data.accessToken
    },
    () => {
      setAccessToken(mockRefreshResponse.accessToken)
      return mockRefreshResponse.accessToken
    },
    { fallbackOn404: true },
  ).finally(() => {
    refreshPromise = null
  })
  refreshPromise = request
  return request
}

// ---- Request: attach Bearer token ----
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token && !matches(config.url, NO_BEARER_PATHS)) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

// ---- Response: normalise errors + silent refresh on 401 ----
async function readErrorBody(data: unknown): Promise<unknown> {
  if (data instanceof Blob) {
    // Blob requests (ID photo) return errors as a Blob; try to read the JSON envelope.
    try {
      return JSON.parse(await data.text())
    } catch {
      return undefined
    }
  }
  return data
}

async function normalizeError(error: unknown): Promise<ApiError> {
  if (error instanceof ApiError) return error
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return new ApiError(0, 'NETWORK_ERROR', 'تعذّر الوصول إلى الخادم. تحقّق من اتصالك بالإنترنت ثم حاول مرة أخرى.')
    }
    return apiErrorFromResponse(error.response.status, await readErrorBody(error.response.data))
  }
  return new ApiError(0, 'UNKNOWN_ERROR', error instanceof Error ? error.message : 'حدث خطأ غير متوقع.')
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const original = error.config as RetriableConfig | undefined
      if (
        error.response?.status === 401 &&
        original &&
        !original._retry &&
        !matches(original.url, NO_REFRESH_PATHS)
      ) {
        original._retry = true
        try {
          const token = await refreshAccessToken()
          original.headers.set('Authorization', `Bearer ${token}`)
          return await apiClient(original)
        } catch {
          // Refresh failed: the session is over.
          clearAccessToken()
          sessionExpiredHandler?.()
        }
      }
    }
    return Promise.reject(await normalizeError(error))
  },
)
