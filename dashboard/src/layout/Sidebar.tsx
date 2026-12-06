import { Box, IconButton } from '@mui/material'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { UI_COLORS, withAlpha } from '../theme/brand'
import { HEADER_HEIGHT, SIDEBAR_WIDTH } from '../theme/theme'
import { SidebarFooter } from './SidebarFooter'
import { SidebarNavLinks } from './SidebarNavLinks'

interface SidebarNavProps {
  onNavigate?: () => void
  showCloseButton?: boolean
  compact?: boolean
}

/** Navigation list shared by the permanent sidebar and the mobile drawer. */
export function SidebarNav({
  onNavigate,
  showCloseButton = false,
  compact = false,
}: SidebarNavProps) {
  const { t } = useTranslation()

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
              // White ring, like the nav links: the default green ring is weak on the dark sidebar.
              '&.Mui-focusVisible': {
                outline: `2px solid ${UI_COLORS.onSidebar}`,
                outlineOffset: -2,
              },
            }}
          >
            <X size={24} />
          </IconButton>
        </Box>
      )}

      <SidebarNavLinks onNavigate={onNavigate} compact={compact} />

      <SidebarFooter onNavigate={onNavigate} compact={compact} />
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