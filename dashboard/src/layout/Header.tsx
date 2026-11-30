import { Box, Button } from '@mui/material'
import { BrandMark } from '../components/BrandMark'
import { HEADER_HEIGHT } from '../theme/theme'

interface HeaderProps {
  menuOpen: boolean
  onMenuClick: () => void
}

/** Minimal header: brand mark + name only. "Menu" text button appears below md. */
export function Header({ menuOpen, onMenuClick }: HeaderProps) {
  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: (t) => t.zIndex.appBar,
        height: HEADER_HEIGHT,
        px: { xs: 2, sm: 3, lg: 4 },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        bgcolor: '#F7F9FD',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <BrandMark />
     <Button
  variant="outlined"
  onClick={onMenuClick}
  aria-expanded={menuOpen}
  aria-controls="mobile-navigation"
  sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
>
  Menu
</Button>
    </Box>
  )
}
