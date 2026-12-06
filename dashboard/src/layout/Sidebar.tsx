import { Box, ButtonBase, Typography, IconButton } from '@mui/material'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  ShieldCheck,
  Inbox,
  Tags,
  LogOut,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useAuth } from '../auth/useAuth'
import { prefetchRoute } from '../router/lazyPages'
import { UI_COLORS, withAlpha } from '../theme/brand'
import { HEADER_HEIGHT, SIDEBAR_WIDTH } from '../theme/theme'
import { NAV_ITEMS } from './navItems'

interface SidebarNavProps {
  onNavigate?: () => void
  showCloseButton?: boolean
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

/** Navigation list shared by the permanent sidebar and the mobile drawer. */
export function SidebarNav({
  onNavigate,
  showCloseButton = false,
  compact = false,
}: SidebarNavProps) {
  const { t } = useTranslation()
  const { user, signOut } = useAuth()

  const [logoutOpen, setLogoutOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const handleConfirmLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await signOut()
    } finally {
      setLoggingOut(false)
      setLogoutOpen(false)
      onNavigate?.()
    }
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        bgcolor: UI_COLORS.sidebar,
        color: UI_COLORS.onSidebar,
      }}
    >
      {/* Mobile Close Button */}
      {showCloseButton && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            px: 2,
            pt: 2,
          }}
        >
          <IconButton
            onClick={onNavigate}
            aria-label={t('nav.closeAria')}
            sx={{
              color: UI_COLORS.onSidebar,
              width: 40,
              height: 40,
              borderRadius: 2,
              '&:hover': {
                bgcolor: withAlpha(UI_COLORS.onSidebar, 0.15),
              },
            }}
          >
            <X size={24} />
          </IconButton>
        </Box>
      )}

      {/* Navigation */}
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

      {/* Sidebar Footer: admin name + logout */}
      <Box
        sx={{
          px: { sm: 0, md: 3 },
          py: 2,
          borderTop: `1px solid ${withAlpha(UI_COLORS.onSidebar, 0.18)}`,
          mx: { sm: 1, md: 2 },
          display: 'grid',
          gap: 1,
        }}
      >
<Typography
  variant="body2"
  title={user?.fullName}
  sx={{
    color: withAlpha(UI_COLORS.onSidebar, 0.75),
    display: compact ? { sm: 'none', md: 'block' } : 'block',
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
    wordBreak: 'normal',
    lineHeight: 1.6,
    textAlign: 'center',
  }}
>
  {user?.fullName}
</Typography>
        <ButtonBase
          onClick={() => setLogoutOpen(true)}
          aria-label={t('nav.logout')}
          title={t('nav.logout')}
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: compact ? { sm: 'center', md: 'flex-start' } : 'flex-start',
            gap: 1.5,
            minHeight: 44,
            px: compact ? { sm: 0, md: 1 } : 1,
            borderRadius: 2,
            fontFamily: 'inherit',
            fontSize: '0.9375rem',
            fontWeight: 600,
            color: withAlpha(UI_COLORS.onSidebar, 0.9),
            '&:hover': { bgcolor: withAlpha(UI_COLORS.onSidebar, 0.1), color: UI_COLORS.onSidebar },
            '&:focus-visible': { outline: `2px solid ${UI_COLORS.onSidebar}`, outlineOffset: -2 },
          }}
        >
          <LogOut size={20} strokeWidth={2} style={{ flexShrink: 0 }} />
          <Box component="span" sx={{ display: compact ? { sm: 'none', md: 'inline' } : 'inline' }}>
            {t('nav.logout')}
          </Box>
        </ButtonBase>
      </Box>

      <ConfirmDialog
        open={logoutOpen}
        title={t('nav.logout')}
        message={t('nav.logoutConfirm')}
        confirmLabel={t('nav.logout')}
        confirmColor="error"
        loading={loggingOut}
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutOpen(false)}
      />
    </Box>
  )
}

/** Permanent sidebar for tablet and desktop (on the right in RTL). */
export function Sidebar() {
  return (
    <Box
      component="aside"
      sx={{
        display: { xs: 'none', sm: 'block' },
        flexShrink: 0,

        width: {
          sm: '76px',
          md: SIDEBAR_WIDTH.md,
          lg: SIDEBAR_WIDTH.lg,
        },

        position: 'fixed',
        top: HEADER_HEIGHT,
        left: 0,

        height: `calc(100vh - ${HEADER_HEIGHT}px)`,

        borderTopRightRadius: 32,
        borderBottomRightRadius: 32,
        overflow: 'hidden',

        boxShadow: `0 10px 30px ${withAlpha(UI_COLORS.sidebar, 0.25)}`,
        zIndex: 1100,
      }}
    >
      <SidebarNav compact />
    </Box>
  )
}