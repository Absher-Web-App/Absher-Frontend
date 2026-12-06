import { lazy, Suspense, useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { PageSkeleton } from '../components/PageSkeleton'
import type { PageSkeletonVariant } from '../components/PageSkeleton'
import type { PageLoader } from './lazyPages'

interface LazyPageProps {
  loader: PageLoader
  skeleton?: PageSkeletonVariant
  /** Overrides the skeleton, e.g. for pages rendered outside the dashboard layout. */
  fallback?: ReactNode
}

/**
 * Loads a page on demand. Layout stays mounted; only this area shows the skeleton.
 * Retry re-creates the lazy component so a failed chunk is requested again.
 * Give each route's <LazyPage> a unique `key` so state never leaks between pages.
 */
export function LazyPage({ loader, skeleton = 'generic', fallback }: LazyPageProps) {
  const [Page, setPage] = useState(() => lazy(loader))
  const handleRetry = useCallback(() => setPage(lazy(loader)), [loader])

  return (
    <ErrorBoundary onRetry={handleRetry}>
      <Suspense fallback={fallback ?? <PageSkeleton variant={skeleton} />}>
        <Page />
      </Suspense>
    </ErrorBoundary>
  )
}