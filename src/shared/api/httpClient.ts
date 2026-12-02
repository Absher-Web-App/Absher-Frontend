import { appConfig } from '../../app/config'
import { ApiError } from './apiError'

type GatewayRequestOptions = Omit<RequestInit, 'body' | 'mode' | 'redirect'> & {
  json?: unknown
  /** Multipart body. The browser sets the multipart Content-Type boundary. */
  form?: FormData
  response?: 'json' | 'empty'
  timeoutMs?: number
}

export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000
const cooldowns = new Map<string, number>()

function getGatewayUrl(path: `/${string}`): URL {
  const base = new URL(appConfig.apiBaseUrl, window.location.origin)
  const url = new URL(`${base.pathname}${path}`, base.origin)
  const endpoint = url.pathname.slice(base.pathname.length)

  if (
    path.startsWith('//') ||
    url.origin !== base.origin ||
    !url.pathname.startsWith(`${base.pathname}/`) ||
    endpoint === '/v1' ||
    endpoint.startsWith('/v1/') ||
    url.hash
  ) {
    throw new TypeError('Use a gateway endpoint path relative to /v1, such as /posts/mine.')
  }

  return url
}

async function readErrorBody(response: Response, signal: RequestInit['signal']): Promise<unknown> {
  try {
    return await response.json()
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    // Proxies can return an empty or non-JSON error response.
    return undefined
  }
}

/** Pass endpoint paths relative to /v1. Use void for 204, 205, or HEAD responses. */
async function performGatewayRequest<T = void>(
  path: `/${string}`,
  { json, form, headers, response: responseType = 'json', ...options }: GatewayRequestOptions = {},
): Promise<T> {
  const url = getGatewayUrl(path)
  const cooldownKey = url.origin + url.pathname
  const retryAt = cooldowns.get(cooldownKey)
  if (retryAt && retryAt > Date.now()) {
    throw new ApiError('Please wait before retrying this request.', {
      kind: 'http', status: 429, body: undefined, retryAfter: String(Math.ceil((retryAt - Date.now()) / 1000)),
    })
  }
  cooldowns.delete(cooldownKey)
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  const body = form ?? JSON.stringify(json)
  if (typeof body === 'string') {
    requestHeaders.set('Content-Type', 'application/json')
  }

  const request = new Request(url, {
    ...options,
    headers: requestHeaders,
    body,
    redirect: 'error',
  })

  let response: Response
  try {
    response = await fetch(request)
  } catch (error) {
    request.signal.throwIfAborted()
    throw new ApiError('Could not reach the API gateway.', { kind: 'network' }, { cause: error })
  }

  if (!response.ok) {
    const error = new ApiError(`The API gateway returned HTTP ${response.status}.`, {
      kind: 'http',
      status: response.status,
      body: await readErrorBody(response, request.signal),
      retryAfter: response.headers.get('Retry-After'),
    })
    if (error.retryAt) cooldowns.set(cooldownKey, error.retryAt)
    throw error
  }

  if (responseType === 'empty' || response.status === 204 || response.status === 205 || request.method === 'HEAD') {
    return undefined as T
  }

  try {
    return await response.json() as T
  } catch (error) {
    request.signal.throwIfAborted()
    const kind = error instanceof SyntaxError ? 'invalid-response' : 'network'
    throw new ApiError('Could not read the API gateway response.', { kind }, { cause: error })
  }
}

/** Deadline includes response-body reads. Caller cancellation remains distinguishable. */
export async function gatewayRequest<T = void>(path: `/${string}`, options: GatewayRequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS, signal: callerSignal, ...rest } = options
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new TypeError('A positive request timeout is required.')
  const controller = new AbortController()
  const signal = callerSignal ? AbortSignal.any([callerSignal, controller.signal]) : controller.signal
  signal.throwIfAborted()
  let abort = () => {}
  const cancelled = new Promise<never>((_resolve, reject) => {
    abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
  })
  const timer = setTimeout(() => controller.abort(new DOMException('Request timed out.', 'TimeoutError')), timeoutMs)
  try {
    return await Promise.race([performGatewayRequest<T>(path, { ...rest, signal }), cancelled])
  } catch (error) {
    if (controller.signal.aborted && !callerSignal?.aborted) {
      throw new ApiError('The request timed out. Check its outcome before retrying a change.', { kind: 'timeout' })
    }
    throw error
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}
