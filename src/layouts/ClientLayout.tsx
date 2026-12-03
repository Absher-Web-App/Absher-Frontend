import { Outlet } from 'react-router'
import { ClientHeader } from '../features/client/home/ClientHeader'
import { AppShell } from './AppShell'

export function ClientLayout() {
  return (
    <AppShell header={<ClientHeader />}>
      <Outlet />
    </AppShell>
  )
}
