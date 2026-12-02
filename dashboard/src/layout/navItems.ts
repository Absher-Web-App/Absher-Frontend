export interface NavItem {
  label: string
  path: string
  /** Match the path exactly (used for the admin root route). */
  end?: boolean
}

/** The 6 FE-1 MVP sections, in order (labels are Arabic). All routes live under /admin/*. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'نظرة عامة', path: '/admin', end: true },
  { label: 'المستخدمون', path: '/admin/users' },
  { label: 'طلبات الخدمة', path: '/admin/posts' },
  { label: 'توثيق هويات المزوّدين', path: '/admin/verifications' },
  { label: 'ملاحظات العملاء والإلغاءات', path: '/admin/moderation' },
  { label: 'فئات الخدمات', path: '/admin/categories' },
]
