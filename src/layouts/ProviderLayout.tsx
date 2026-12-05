import { Outlet } from 'react-router'
import { lazy, Suspense } from 'react'
import { appConfig } from '../app/config'
import { ProviderHeader } from '../features/provider/components/ProviderHeader'
import { AppShell } from './AppShell'

const MockProviderControls = import.meta.env.DEV ? lazy(() => import('../mocks/provider/MockProviderControls')) : null

export function ProviderLayout() {
  return (
    <AppShell header={<ProviderHeader />}>
      {MockProviderControls && appConfig.showDevTools && <div className="landing-container"><Suspense fallback={null}><MockProviderControls /></Suspense></div>}
      <Outlet />
    </AppShell>
  )
}
