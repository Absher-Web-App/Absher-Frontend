import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { getClientDemoRoute } from './clientDemo.routes.ts'
import type { ClientDemoRoute } from './clientDemo.routes.ts'
import OffersDemo from './features/client/offers/OffersDemo.tsx'
import { createMockOfferScenario } from './mocks/offers.mock.ts'
import { mockPaymentHistory } from './mocks/payments.mock.ts'
import { mockProviderProfile } from './mocks/providers.mock.ts'
import PaymentHistoryPage from './pages/client/PaymentHistoryPage.tsx'
import ProviderProfilePage from './pages/client/ProviderProfilePage.tsx'

export default function ClientDemo({ initialRoute }: { initialRoute: ClientDemoRoute }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  )
  const [scenario] = useState(() => createMockOfferScenario(mockPaymentHistory))
  const [route, setRoute] = useState(initialRoute)
  const [isSignedOut, setIsSignedOut] = useState(false)

  useEffect(() => {
    function syncRoute() {
      const current = getClientDemoRoute(window.location)
      if (current) setRoute(current)
    }
    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey
      || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null
    if (!(link instanceof HTMLAnchorElement) || link.origin !== window.location.origin
      || link.target || link.hasAttribute('download')) return
    const nextRoute = getClientDemoRoute(new URL(link.href))
    if (!nextRoute) return

    event.preventDefault()
    if (window.location.href !== link.href) window.history.pushState(null, '', link.href)
    setRoute(nextRoute)
  }

  if (isSignedOut) {
    return (
      <main>
        <h1>Signed out of the demo</h1>
        <a href="/?offers-demo">Start a new demo session</a>
      </main>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <div onClick={navigate}>
        <nav aria-label="Client demo">
          <a href="/?offers-demo" aria-current={route.page === 'offers' ? 'page' : undefined}>Offers demo</a>
          {' · '}
          <a href="/client/payments" aria-current={route.page === 'payments' ? 'page' : undefined}>
            Payment history
          </a>
          {' '}
          {route.page !== 'provider' && (
            <button
              type="button"
              onClick={() => {
                queryClient.clear()
                setIsSignedOut(true)
              }}
            >
              Sign out of demo
            </button>
          )}
        </nav>
        {route.page === 'offers' && <OffersDemo scenario={scenario} />}
        {route.page === 'payments' && <PaymentHistoryPage source={scenario.fetchPayments} />}
        {route.page === 'provider' && (
          <ProviderProfilePage providerId={route.providerId} source={mockProviderProfile} />
        )}
      </div>
    </QueryClientProvider>
  )
}
