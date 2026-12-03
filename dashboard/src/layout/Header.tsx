import { Box, Button, Chip } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { UI_COLORS } from '../theme/brand'
import { HEADER_HEIGHT } from '../theme/theme'

interface HeaderProps {
  menuOpen: boolean
  onMenuClick: () => void
}

/** Minimal header: the official Absher logo. The menu button appears on small screens. */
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
        bgcolor: 'background.paper',
        borderBottom: `3px solid ${UI_COLORS.softAccent}`,
      }}
    >
      <Box component={RouterLink} to="/admin" aria-label="أبشر، الصفحة الرئيسية للوحة التحكم" sx={{ display: 'inline-flex' }}>
        <BrandMark height={44} />
      </Box>
      {__DASHBOARD_DEMO__ && <Chip size="small" label="وضع العرض التجريبي" color="warning" />}
     <Button
  variant="outlined"
  onClick={onMenuClick}
  aria-expanded={menuOpen}
  aria-controls="mobile-navigation"
  sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
>
  القائمة
</Button>
    </Box>
  )
}
