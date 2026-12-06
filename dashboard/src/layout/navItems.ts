export interface NavItem {
  /** Translation key (see src/i18n/locales). */
  labelKey: string
  path: string
  /** Match the path exactly (used for the admin root route). */
  end?: boolean
}

/** The 6 FE-1 MVP sections, in order. All routes live under /admin/*. */
export const NAV_ITEMS: readonly NavItem[] = [
  { labelKey: 'nav.overview', path: '/admin', end: true },
  { labelKey: 'nav.users', path: '/admin/users' },
  { labelKey: 'nav.posts', path: '/admin/posts' },
  { labelKey: 'nav.verifications', path: '/admin/verifications' },
  { labelKey: 'nav.moderation', path: '/admin/moderation' },
  { labelKey: 'nav.categories', path: '/admin/categories' },
]
