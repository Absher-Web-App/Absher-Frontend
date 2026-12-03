import { Box } from '@mui/material'
import loginPromoImage from '../../assets/brand/absher-login-promo.webp'
import { BRAND_PALETTE, UI_COLORS } from '../../theme/brand'

/** Share of the screen taken by the promo image (md and up). Raise it for a bigger image, lower it for a smaller one. */
const PROMO_PANEL_WIDTH = '44%'

/** Promotional image panel (left in RTL). The image fills the whole panel; the bottom of the artwork is cropped when the panel is wider than the image. */
export function LoginPromoPanel() {
  return (
    <Box
      sx={{
        display: { xs: 'none', md: 'block' },
        position: 'relative',
        flex: `0 0 ${PROMO_PANEL_WIDTH}`,
        overflow: 'hidden',
        bgcolor: UI_COLORS.card,
        borderInlineStart: `4px solid ${BRAND_PALETTE.primary.blueLight}`,
      }}
    >
      <Box
        component="img"
        src={loginPromoImage}
        alt="أبشر: مشاويرك علينا، ووقتك إليك"
        width={730}
        height={1024}
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center top',
        }}
      />
    </Box>
  )
}
