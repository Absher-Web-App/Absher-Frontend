import { Box, ButtonBase, Typography } from '@mui/material'
import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/useAuth'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { UI_COLORS, withAlpha } from '../theme/brand'

interface SidebarFooterProps {
  /** Called after sign-out finishes (closes the mobile drawer). */
  onNavigate?: () => void
  compact?: boolean
}

/** Sidebar footer: admin name + logout button, with its confirmation dialog and sign-out logic. */
export function SidebarFooter({ onNavigate, compact = false }: SidebarFooterProps) {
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
    <>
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
    </>
  )
}