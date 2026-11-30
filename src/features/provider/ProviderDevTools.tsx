import { lazy, Suspense } from 'react'
import { appConfig } from '../../app/config'

// Loaded only in development mock mode, so production bundles never include mock data.
const Controls = import.meta.env.DEV && appConfig.useMockApi
  ? lazy(() => import('../../mocks/provider/MyOffersDemoControls'))
  : null

/** Pass postId on a job page to enable "simulate client action" buttons. */
export function ProviderDevTools({ postId }: { postId?: string }) {
  return Controls ? <Suspense fallback={null}><Controls postId={postId} /></Suspense> : null
}
