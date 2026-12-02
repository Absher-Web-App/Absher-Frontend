import { Link, NavLink, Outlet } from 'react-router'
import { lazy, Suspense } from 'react'
import { appConfig } from '../app/config'
import { SignOutButton } from '../features/auth/components/SignOutButton'

const MockProviderControls = import.meta.env.DEV ? lazy(() => import('../mocks/provider/MockProviderControls')) : null

export function ProviderLayout() {
  return (
    <>
      <nav aria-label="Provider navigation">
        <ul>
          <li><Link to="/">Home</Link></li>
          <li><NavLink to="/provider" end>Dashboard</NavLink></li>
          <li><NavLink to="/provider/posts">Open posts</NavLink></li>
          <li><NavLink to="/provider/offers">My offers</NavLink></li>
          <li><NavLink to="/provider/jobs">Active jobs</NavLink></li>
          <li><NavLink to="/provider/profile">My profile</NavLink></li>
          <li><NavLink to="/provider/earnings">Earnings</NavLink></li>
          <li><SignOutButton /></li>
        </ul>
      </nav>
      <main>
        {MockProviderControls && appConfig.showDevTools && <Suspense fallback={null}><MockProviderControls /></Suspense>}
        <Outlet />
      </main>
    </>
  )
}
