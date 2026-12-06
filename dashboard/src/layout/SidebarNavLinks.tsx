import { Box, ButtonBase } from '@mui/material'
import { LayoutDashboard, Users, ClipboardList, ShieldCheck, Inbox, Tags } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import { prefetchRoute } from '../router/lazyPages'
import { UI_COLORS, withAlpha } from '../theme/brand'
import { NAV_ITEMS } from './navItems'

interface SidebarNavLinksProps {
  onNavigate?: () => void
  compact?: boolean
}

// Icons for sidebar navigation
const NAV_ICONS: Record<string, LucideIcon> = {
  '/admin': LayoutDashboard,
  '/admin/users': Users,
  '/admin/posts': ClipboardList,
  '/admin/verifications': ShieldCheck,
  '/admin/moderation': Inbox,
  '/admin/categories': Tags,
}

/** The scrolling list of section links (with route prefetching) inside the sidebar. */
export function SidebarNavLinks({ onNavigate, compact = false }: SidebarNavLinksProps) {
  const { t } = useTranslation()

  return (
    <Box
      component="nav"
      aria-label={t('nav.mainAria')}
      sx={{
        flex: 1,
        py: 3,
        overflowY: 'auto',
      }}
    >
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'grid',
          gap: 0.5,
        }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.path]
          const label = t(item.labelKey)

          return (
            <li key={item.path}>
              <ButtonBase
                component={NavLink}
                to={item.path}
                end={item.end}
                onClick={onNavigate}
                onMouseEnter={() => prefetchRoute(item.path)}
                onFocus={() => prefetchRoute(item.path)}
                onTouchStart={() => prefetchRoute(item.path)}
                aria-label={compact ? label : undefined}
                title={compact ? label : undefined}
                sx={{
                  display: 'flex',
                  alignItems: 'center',

                  justifyContent: compact
                    ? { sm: 'center', md: 'flex-start' }
                    : 'flex-start',

                  gap: 1.5,

                  width: compact
                    ? { sm: '52px', md: 'calc(100% - 12px)' }
                    : 'calc(100% - 12px)',

                  minHeight: 48,

                  ml: compact
                    ? { sm: '12px', md: '12px' }
                    : 1.5,

                  pl: compact
                    ? { sm: 0, md: 2.5 }
                    : 2.5,

                  pr: compact
                    ? { sm: 0, md: 2 }
                    : 2,

                  textAlign: 'start',
                  fontFamily: 'inherit',
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  color: withAlpha(UI_COLORS.onSidebar, 0.82),
                  // Flush with the content edge, rounded on the outer side (mirrored for RTL).
                  borderRadius: '24px 0 0 24px',

                  transition:
                    'background-color 150ms, color 150ms',

                  '&:hover': {
                    bgcolor: withAlpha(UI_COLORS.onSidebar, 0.1),
                    color: UI_COLORS.onSidebar,
                  },

                  '&:focus-visible': {
                    outline: `2px solid ${UI_COLORS.onSidebar}`,
                    outlineOffset: -2,
                  },

                  '&.active': {
                    bgcolor: UI_COLORS.sidebarActive,
                    color: UI_COLORS.onSidebar,
                    fontWeight: 800,
                    '& svg': { color: UI_COLORS.onSidebar },
                  },
                }}
              >
                {Icon && (
                  <Icon
                    size={20}
                    strokeWidth={2}
                    style={{ flexShrink: 0 }}
                  />
                )}

                <Box
                  component="span"
                  sx={{
                    display: compact
                      ? { sm: 'none', md: 'inline' }
                      : 'inline',
                  }}
                >
                  {label}
                </Box>
              </ButtonBase>
            </li>
          )
        })}
      </Box>
    </Box>
  )
}