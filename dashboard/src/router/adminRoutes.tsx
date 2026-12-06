import type { RouteObject } from 'react-router-dom'
import { AdminRouteGuard } from '../auth/AdminRouteGuard'
import { FullPageSpinner } from '../components/FullPageSpinner'
import { DashboardLayout } from '../layout/DashboardLayout'
import { LazyPage } from './LazyPage'
import { pageLoaders } from './lazyPages'

/**
 * FE-1 route tree. The shared app router (src/router/routes.tsx) mounts this array;
 * FE-2 / FE-3 add their own routes next to it without touching this file.
 * /admin/login is public; everything else under /admin is behind AdminRouteGuard.
 */
export const adminRoutes: RouteObject[] = [
  { path: '/admin/login', element: <LazyPage key="login" loader={pageLoaders.login} fallback={<FullPageSpinner />} /> },
  {
    element: <AdminRouteGuard />,
    children: [
      {
        path: '/admin',
        element: <DashboardLayout />,
        children: [
          { index: true, element: <LazyPage key="overview" loader={pageLoaders.overview} skeleton="overview" /> },
          { path: 'users', element: <LazyPage key="users" loader={pageLoaders.users} skeleton="table" /> },
          { path: 'posts', element: <LazyPage key="posts" loader={pageLoaders.posts} skeleton="table" /> },
          { path: 'verifications', element: <LazyPage key="verifications" loader={pageLoaders.verifications} skeleton="table" /> },
          { path: 'moderation', element: <LazyPage key="moderation" loader={pageLoaders.moderation} skeleton="table" /> },
          { path: 'categories', element: <LazyPage key="categories" loader={pageLoaders.categories} skeleton="table" /> },
          { path: '*', element: <LazyPage key="not-found" loader={pageLoaders.notFound} /> },
        ],
      },
    ],
  },
]