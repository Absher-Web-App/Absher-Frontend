import type { ComponentType } from 'react'

export type PageLoader = () => Promise<{ default: ComponentType }>

/**
 * One dynamic import per routed page => one chunk per page in the production build.
 * AnalyticsPage and SettingsPage exist but are intentionally NOT listed (outside FE-1 MVP).
 */
export const pageLoaders = {
  overview: () => import('../pages/DashboardPage'),
  users: () => import('../pages/UsersPage'),
  posts: () => import('../pages/RequestsPage'),
  verifications: () => import('../pages/VerificationsPage'),
  moderation: () => import('../pages/ModerationPage'),
  categories: () => import('../pages/CategoriesPage'),
  login: () => import('../pages/AdminLoginPage'),
  notFound: () => import('../pages/AdminNotFoundPage'),
} satisfies Record<string, PageLoader>

const loaderByPath: Record<string, PageLoader> = {
  '/admin': pageLoaders.overview,
  '/admin/users': pageLoaders.users,
  '/admin/posts': pageLoaders.posts,
  '/admin/verifications': pageLoaders.verifications,
  '/admin/moderation': pageLoaders.moderation,
  '/admin/categories': pageLoaders.categories,
}

/** Lightweight prefetch for a single route (hover / focus / touch on its nav link). */
export function prefetchRoute(path: string): void {
  loaderByPath[path]?.().catch(() => {
    // Ignore: the real navigation will surface the error through the Error Boundary.
  })
}