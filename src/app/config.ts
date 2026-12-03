interface AppConfig {
  appName: string
  apiBaseUrl: string
  useMockApi: boolean
  /** Demo toolbar and mock scenario panels. Off unless VITE_SHOW_DEV_TOOLS=true with the mock API. */
  showDevTools: boolean
}

function getGatewayBaseUrl(value: string | undefined): string {
  if (!value) {
    return '/v1'
  }

  let url: URL
  try {
    url = new URL(value)
  } catch (error) {
    throw new Error('VITE_API_BASE_URL must be a valid HTTP(S) gateway URL.', {
      cause: error,
    })
  }

  const path = url.pathname.replace(/\/+$/, '')
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    (path !== '' && path !== '/v1') ||
    url.username || url.password || url.search || url.hash
  ) {
    throw new Error('VITE_API_BASE_URL must be an HTTP(S) origin or end in /v1, with no credentials, query, or fragment.')
  }

  return `${url.origin}/v1`
}

export const appConfig: AppConfig = {
  appName: import.meta.env.VITE_APP_NAME?.trim() || 'Absher',
  apiBaseUrl: getGatewayBaseUrl(import.meta.env.VITE_API_BASE_URL?.trim()),
  useMockApi: import.meta.env.DEV && (
    import.meta.env.VITE_USE_MOCK_API === 'true' || Boolean(import.meta.env.VITE_MOCK_SESSION)
  ),
  showDevTools: import.meta.env.DEV && import.meta.env.VITE_SHOW_DEV_TOOLS === 'true' && (
    import.meta.env.VITE_USE_MOCK_API === 'true' || Boolean(import.meta.env.VITE_MOCK_SESSION)
  ),
}
