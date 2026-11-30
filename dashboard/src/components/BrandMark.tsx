import { Box, Typography } from '@mui/material'

/**
 * TEMPORARY brand mark (text-based). Replace the inner <Box> with the real
 * Absher logo asset from src/assets when it is available.
 * This is the only graphic element allowed in the dashboard chrome.
 */
interface BrandMarkProps {
  /** Light-on-dark variant for purple backgrounds. */
  inverted?: boolean
}

export function BrandMark({ inverted = false }: BrandMarkProps) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <Box
        aria-hidden="true"
        sx={{
          width: 38,
          height: 38,
          borderRadius: '12px',
          display: 'grid',
          placeItems: 'center',
          color: inverted ? 'primary.main' : 'primary.contrastText',
          fontWeight: 800,
          fontSize: '1.25rem',
          background: inverted ? '#FFFFFF' : 'linear-gradient(135deg, #7A7EC7 0%, #47489A 100%)',
        }}
      >
        A
      </Box>
      <Typography
        component="span"
        sx={{ fontWeight: 800, fontSize: '1.375rem', color: inverted ? '#FFFFFF' : 'primary.main', letterSpacing: '-0.01em' }}
      >
        Absher
      </Typography>
    </Box>
  )
}
