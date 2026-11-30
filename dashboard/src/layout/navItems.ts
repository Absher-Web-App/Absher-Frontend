export interface NavItem {
  label: string
  path: string
  /** Match the path exactly (used for the admin root route). */
  end?: boolean
}

/** The 6 FE-1 MVP sections, in order. All routes live under /admin/*. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Overview', path: '/admin', end: true },
  { label: 'Users', path: '/admin/users' },
  { label: 'Service Requests', path: '/admin/posts' },
  { label: 'Provider ID Verifications', path: '/admin/verifications' },
  { label: 'Moderation Inbox', path: '/admin/moderation' },
  { label: 'Service Categories', path: '/admin/categories' },
]
