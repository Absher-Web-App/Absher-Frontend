import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import i18n from '../i18n'
import { ApiError, apiErrorFromResponse } from './errors'
import { clearAccessToken, getAccessToken, setAccessToken } from './tokenStore'
import type { AccessTokenResponse } from './types'

const baseURL = import.meta.env.VITE_API_BASE_URL
if (!baseURL && !__DASHBOARD_DEMO__) {
  console.error('VITE_API_BASE_URL is not set. Copy .env.example to .env and restart the dev server.')
}

export const apiClient = axios.create({ baseURL, withCredentials: true })

const NO_BEARER_PATHS = ['/auth/login', '/auth/refresh', '/auth/register']
const NO_REFRESH_PATHS = [...NO_BEARER_PATHS, '/auth/logout']

type SessionRequest = InternalAxiosRequestConfig & {
  session?: number
  authenticated?: boolean
  refreshGeneration?: number
  replayed?: boolean
}

let session = 0
let refreshGeneration = 0
let sessionExpiredHandler: ((error: unknown) => void) | null = null
let refresh: { session: number; promise: Promise<string> } | null = null

export function setSessionExpiredHandler(handler: ((error: unknown) => void) | null): void {
  sessionExpiredHandler = handler
}

export function invalidateAdminSession(): void {
  session += 1
  clearAccessToken()
}

function sessionEnded(): ApiError {
  return new ApiError(401, 'SESSION_ENDED', i18n.t('errors.sessionEnded'))
}

export function refreshAccessToken(): Promise<string> {
  if (refresh?.session === session) return refresh.promise

  // The cookie rotates, so concurrent requests in the same session share one refresh.
  const requestedSession = session
  const promise = apiClient
    .post<AccessTokenResponse>('/auth/refresh', undefined, { timeout: 8000 })
    .then(({ data }) => {
      if (session !== requestedSession) throw sessionEnded()
      setAccessToken(data.accessToken)
      refreshGeneration += 1
      return data.accessToken
    })
    .finally(() => {
      if (refresh?.promise === promise) refresh = null
    })

  refresh = { session: requestedSession, promise }
  return promise
}

apiClient.interceptors.request.use((config: SessionRequest) => {
  config.session ??= session
  const token = getAccessToken()
  config.authenticated = !!token
  config.refreshGeneration = refreshGeneration
  if (token && !NO_BEARER_PATHS.includes(config.url ?? '')) {
    config.headers.set('Authorization', 'Bearer ' + token)
  }
  return config
}, undefined, { synchronous: true })

async function normalizeError(error: unknown): Promise<ApiError> {
  if (error instanceof ApiError) return error
  if (axios.isAxiosError(error)) {
    if (axios.isCancel(error)) return new ApiError(0, 'CANCELLED', i18n.t('errors.cancelled'))
    if (!error.response) {
      return new ApiError(0, 'NETWORK_ERROR', i18n.t('errors.network'))
    }
    let body: unknown = error.response.data
    if (body instanceof Blob) {
      // Private image requests also receive the standard error envelope as a Blob.
      try {
        body = JSON.parse(await body.text())
      } catch {
        body = undefined
      }
    }
    return apiErrorFromResponse(error.response.status, body)
  }
  return new ApiError(0, 'UNKNOWN_ERROR', i18n.t('errors.unknown'))
}

apiClient.interceptors.response.use(
  (response) => {
    const request = response.config as SessionRequest
    if (request.url !== '/auth/logout' && request.session !== session) throw sessionEnded()
    return response
  },
  async (error: unknown) => {
    const request = axios.isAxiosError(error) ? error.config as SessionRequest | undefined : undefined
    if (request && request.url !== '/auth/logout' && request.session !== session) throw sessionEnded()
    if (
      request && request.authenticated && !request.replayed &&
      axios.isAxiosError(error) && error.response?.status === 401 &&
      !NO_REFRESH_PATHS.includes(request.url ?? '')
    ) {
      if (request.refreshGeneration === refreshGeneration) {
        try {
          await refreshAccessToken()
        } catch (refreshError) {
          if (request.session === session) {
            invalidateAdminSession()
            sessionExpiredHandler?.(refreshError)
          }
          throw sessionEnded()
        }
      }
      if (request.session !== session) throw sessionEnded()
      if (request.signal?.aborted) throw new ApiError(0, 'CANCELLED', i18n.t('errors.cancelled'))

      if (request.method === 'get' || request.method === 'head') {
        request.replayed = true
        return apiClient(request)
      }
      throw new ApiError(401, 'WRITE_REQUIRES_CONFIRMATION', i18n.t('errors.writeRequiresConfirmation'))
    }
    const normalized = await normalizeError(error)
    if (request && request.url !== '/auth/logout' && request.session !== session) throw sessionEnded()
    throw normalized
  },
)
