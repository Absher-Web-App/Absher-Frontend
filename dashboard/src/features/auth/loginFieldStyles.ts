import { BRAND_PALETTE, UI_COLORS } from '../../theme/brand'

/** Input look: soft field with a hairline border and small label above it. Hover and focus states come from the theme. */
export const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '10px',
    bgcolor: UI_COLORS.card,
    '& input': { py: 1.25, fontSize: '0.875rem' },
    // Browser autofill paints its own light-blue box inside the field; make it match the white field instead.
    '& input:-webkit-autofill': {
      WebkitBoxShadow: `0 0 0 100px ${UI_COLORS.card} inset`,
      WebkitTextFillColor: UI_COLORS.text,
      caretColor: UI_COLORS.text,
      borderRadius: 'inherit',
    },
    '& .MuiOutlinedInput-notchedOutline': { borderColor: UI_COLORS.divider },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: BRAND_PALETTE.primary.blueLight },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: BRAND_PALETTE.primary.blueLight,
      borderWidth: 2,
    },
    '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: UI_COLORS.error },
  },
  '& .MuiInputAdornment-root': { color: UI_COLORS.textLabel },
} as const

export const labelSx = {
  display: 'block',
  mb: 0.75,
  fontSize: '0.8125rem',
  fontWeight: 600,
  color: UI_COLORS.textMuted,
} as const
