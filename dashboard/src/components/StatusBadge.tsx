import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { UI_COLORS, withAlpha } from '../theme/brand'

/**
 * The one status vocabulary used by every table and card:
 *  success = active / verified / completed,  warning = pending / needs attention,
 *  error = suspended / rejected / cancelled,  info = in-flight, neutral = inactive / unverified.
 */
export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral'

const TONES: Record<StatusTone, { color: string; background: string }> = {
  success: { color: UI_COLORS.primary, background: withAlpha(UI_COLORS.badge, 0.4) },
  warning: { color: UI_COLORS.warning, background: withAlpha(UI_COLORS.warning, 0.12) },
  error: { color: UI_COLORS.error, background: withAlpha(UI_COLORS.error, 0.1) },
  info: { color: UI_COLORS.info, background: withAlpha(UI_COLORS.info, 0.12) },
  neutral: { color: UI_COLORS.textMuted, background: withAlpha(UI_COLORS.text, 0.07) },
}

interface StatusBadgeProps {
  label: ReactNode
  tone?: StatusTone
  /** Leading dot. Turn it off for plain labels such as roles. */
  dot?: boolean
}

/** Soft pill badge. Color is never the only signal: the label always states the status in words. */
export function StatusBadge({ label, tone = 'neutral', dot = true }: StatusBadgeProps) {
  const { color, background } = TONES[tone]
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        maxWidth: '100%',
        minHeight: 26,
        px: 1.25,
        py: 0.25,
        borderRadius: '999px',
        bgcolor: background,
        color,
        fontSize: '0.8125rem',
        fontWeight: 700,
        lineHeight: 1.5,
        verticalAlign: 'middle',
      }}
    >
      {dot ? (
        <Box
          component="span"
          aria-hidden="true"
          sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'currentColor', flexShrink: 0 }}
        />
      ) : null}
      {label}
    </Box>
  )
}