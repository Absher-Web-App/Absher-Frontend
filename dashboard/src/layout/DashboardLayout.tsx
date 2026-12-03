import { Box, Drawer } from '@mui/material'
import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import backgroundImage from '../assets/brand/absher-login-promo.webp'
import { SIDEBAR_WIDTH } from '../theme/theme'
import { Header } from './Header'
import { Sidebar, SidebarNav } from './Sidebar'

/** Shared shell. Header and sidebar stay mounted while page content lazy-loads. */
export function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const toggleDrawer = useCallback(() => setDrawerOpen((open) => !open), [])

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',

        '&::before': {
          content: '""',
          position: 'fixed',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
          backgroundImage: `url(${backgroundImage})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          opacity: 0.06,
        },
      }}
    >
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'absolute',
          left: 8,
          top: -64,
          zIndex: (t) => t.zIndex.tooltip,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          px: 2,
          py: 1,
          borderRadius: 2,
          '&:focus': { top: 8 },
        }}
      >
        تخطَّ إلى المحتوى
      </Box>

      <Header menuOpen={drawerOpen} onMenuClick={toggleDrawer} />


<Box sx={{ display: 'flex', flex: 1, minWidth: 0 }}>
  <Sidebar />

  <Box
    component="main"
    id="main-content"
    tabIndex={-1}
    sx={{
      flex: 1,
      minWidth: 0,
      ml: {
        xs: 0,
        sm: '76px',
        md: `${SIDEBAR_WIDTH.md}px`,
        lg: `${SIDEBAR_WIDTH.lg}px`,
      },
      p: { xs: 2, sm: 3, lg: 4 },
      outline: 'none',
      boxSizing: 'border-box',
    }}
  >
    <Outlet />
  </Box>
</Box>


     <Drawer
  id="mobile-navigation"
  open={drawerOpen}
  onClose={closeDrawer}
sx={{ display: { xs: 'block', sm: 'none' } }}
  slotProps={{
    paper: {
      sx: {
        width: SIDEBAR_WIDTH.lg,
        maxWidth: '85vw',
      },
    },
  }}
>
  <SidebarNav
    onNavigate={closeDrawer}
    showCloseButton
  />
</Drawer>
    </Box>
  )
}