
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
import { NavLink } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useAuth } from '../auth/useAuth'
import { prefetchRoute } from '../router/lazyPages'
import { HEADER_HEIGHT, SIDEBAR_BG, SIDEBAR_WIDTH } from '../theme/theme'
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
        bgcolor: SIDEBAR_BG,
        color: '#fff',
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
            aria-label="Close navigation menu"
            sx={{
              color: '#fff',
              width: 40,
              height: 40,
              borderRadius: 2,
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.15)',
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
        aria-label="Main navigation"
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
                  aria-label={compact ? item.label : undefined}
                  title={compact ? item.label : undefined}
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

                    textAlign: 'left',
                    fontFamily: 'inherit',
                    fontSize: '0.9375rem',
                    fontWeight: 600,
                    color: 'rgba(255, 255, 255, 0.75)',
                    borderRadius: '24px 0 0 24px',

                    transition:
                      'background-color 150ms, color 150ms',

                    '&:hover': {
                      bgcolor: 'rgba(255, 255, 255, 0.1)',
                      color: '#fff',
                    },

                    '&:focus-visible': {
                      outline: '2px solid #fff',
                      outlineOffset: -2,
                    },

                    '&.active': {
                      bgcolor: '#F7F9FD',
                      color: 'primary.main',
                      fontWeight: 800,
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
                    {item.label}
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
          borderTop: '1px solid rgba(255, 255, 255, 0.18)',
          mx: { sm: 1, md: 2 },
          display: 'grid',
          gap: 1,
        }}
      >
        <Typography
          variant="body2"
          noWrap
          title={user?.fullName}
          sx={{
            color: 'rgba(255, 255, 255, 0.7)',
            display: compact ? { sm: 'none', md: 'block' } : 'block',
          }}
        >
         
        </Typography>
        <ButtonBase
          onClick={() => setLogoutOpen(true)}
          aria-label="Log out"
          title="Log out"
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
            color: 'rgba(255, 255, 255, 0.85)',
            '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)', color: '#fff' },
            '&:focus-visible': { outline: '2px solid #fff', outlineOffset: -2 },
          }}
        >
          <LogOut size={20} strokeWidth={2} style={{ flexShrink: 0 }} />
          <Box component="span" sx={{ display: compact ? { sm: 'none', md: 'inline' } : 'inline' }}>
            Log out
          </Box>
        </ButtonBase>
      </Box>

      <ConfirmDialog
        open={logoutOpen}
        title="Log out"
        message="Are you sure you want to log out?"
        confirmLabel="Log out"
        confirmColor="error"
        loading={loggingOut}
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutOpen(false)}
      />
    </Box>
  )
}

/** Permanent sidebar for tablet and desktop. */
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

        boxShadow: '0 10px 30px rgba(71, 72, 154, 0.25)',
        zIndex: 1100,
      }}
    >
      <SidebarNav compact />
    </Box>
  )
}