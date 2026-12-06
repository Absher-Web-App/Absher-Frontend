import { createTheme } from '@mui/material/styles'
import { arSA, enUS } from '@mui/material/locale'
import { FONT_FAMILY, UI_COLORS, withAlpha } from './brand'

export const SIDEBAR_WIDTH = { md: 220, lg: 248 } as const
export const HEADER_HEIGHT = 72

const CARD_RADIUS = 18
const CONTROL_RADIUS = 12
const CARD_SHADOW = `0 6px 24px ${withAlpha(UI_COLORS.sidebar, 0.07)}`
const FOCUS_RING = `2px solid ${UI_COLORS.primary}`

export type ThemeLanguage = 'ar' | 'en'

/**
 * The MUI theme. Colors come from src/theme/brand.ts (official Absher palette),
 * typography is Cairo (registered in src/index.css), and direction follows the language:
 * RTL for Arabic, LTR for English. The matching Emotion cache lives in src/theme/RtlProvider.tsx.
 */
export function createAppTheme(language: ThemeLanguage) {
  return createTheme(
  {
    direction: language === 'ar' ? 'rtl' : 'ltr',
    cssVariables: true,
    palette: {
      primary: {
        main: UI_COLORS.primary,
        light: UI_COLORS.accent,
        dark: UI_COLORS.primaryDark,
        contrastText: UI_COLORS.card,
      },
      secondary: { main: UI_COLORS.sidebar, light: UI_COLORS.accent, dark: UI_COLORS.sidebar, contrastText: UI_COLORS.card },
      success: { main: UI_COLORS.primary, contrastText: UI_COLORS.card },
      warning: { main: UI_COLORS.warning, contrastText: UI_COLORS.card },
      error: { main: UI_COLORS.error, contrastText: UI_COLORS.card },
      info: { main: UI_COLORS.info, contrastText: UI_COLORS.card },
      background: { default: UI_COLORS.background, paper: UI_COLORS.card },
      text: { primary: UI_COLORS.text, secondary: UI_COLORS.textMuted },
      divider: UI_COLORS.divider,
    },
    shape: { borderRadius: CONTROL_RADIUS },
    typography: {
      fontFamily: FONT_FAMILY,
      // Cairo has tall Arabic glyphs, so line heights stay generous to avoid clipping.
      fontSize: 14,
      h1: { fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.45 },
      h2: { fontSize: '1.375rem', fontWeight: 800, lineHeight: 1.5 },
      h3: { fontSize: '1.125rem', fontWeight: 700, lineHeight: 1.5 },
      h4: { fontSize: '1rem', fontWeight: 700, lineHeight: 1.5 },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 700 },
      body1: { lineHeight: 1.7 },
      body2: { lineHeight: 1.65 },
      button: { textTransform: 'none', fontWeight: 700, lineHeight: 1.6 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { fontFamily: FONT_FAMILY, backgroundColor: UI_COLORS.background },
          'a:focus-visible': { outline: FOCUS_RING, outlineOffset: 2 },
          '::selection': { backgroundColor: UI_COLORS.softAccent, color: UI_COLORS.text },
        },
      },
      MuiButtonBase: {
        styleOverrides: {
          root: { '&.Mui-focusVisible': { outline: FOCUS_RING, outlineOffset: 2 } },
        },
      },
      // Inset ring: Tabs and menu lists clip overflow, which would cut off the outside ring.
      MuiMenuItem: {
        styleOverrides: { root: { '&.Mui-focusVisible': { outlineOffset: -2 } } },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            borderRadius: CARD_RADIUS,
            boxShadow: CARD_SHADOW,
            border: `1px solid ${UI_COLORS.divider}`,
          },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: CONTROL_RADIUS,
            minHeight: 40,
            padding: '8px 18px',
            '@media (pointer: coarse)': { minHeight: 44 },
            '&.Mui-disabled': { opacity: 0.55 },
            // Variant + color rules. MUI no longer types `containedPrimary` / `outlinedPrimary` / `textInherit`
            // as style keys, so they are targeted with the classes MUI puts on the element instead.
            '&.MuiButton-contained.MuiButton-colorPrimary': {
              '&:hover': { backgroundColor: UI_COLORS.primaryDark },
              '&:active': { backgroundColor: UI_COLORS.primaryDark },
              '&.Mui-disabled': { backgroundColor: UI_COLORS.primary, color: UI_COLORS.card },
            },
            '&.MuiButton-outlined.MuiButton-colorPrimary': {
              borderColor: UI_COLORS.primary,
              '&:hover': { backgroundColor: UI_COLORS.softAccent, borderColor: UI_COLORS.primaryDark },
            },
            '&.MuiButton-text.MuiButton-colorInherit': {
              '&:hover': { backgroundColor: UI_COLORS.softAccent },
            },
          },
          sizeSmall: { minHeight: 34, padding: '4px 12px' },
          sizeLarge: { minHeight: 48 },
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { '&:hover': { backgroundColor: UI_COLORS.softAccent } } },
      },
      MuiLink: {
        defaultProps: { underline: 'hover' },
        styleOverrides: { root: { color: UI_COLORS.primary, fontWeight: 600 } },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: CONTROL_RADIUS,
            backgroundColor: UI_COLORS.card,
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: UI_COLORS.accent },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: UI_COLORS.primary, borderWidth: 2 },
            '&.Mui-disabled': { backgroundColor: UI_COLORS.background },
          },
          notchedOutline: { borderColor: UI_COLORS.divider },
        },
      },
      MuiInputLabel: {
        styleOverrides: { root: { color: UI_COLORS.textLabel, '&.Mui-focused': { color: UI_COLORS.primary } } },
      },
      MuiRadio: {
        styleOverrides: { root: { '&.Mui-checked': { color: UI_COLORS.primary } } },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { borderColor: UI_COLORS.divider, padding: '14px 16px' },
          head: {
            backgroundColor: UI_COLORS.softAccent,
            color: UI_COLORS.primaryDark,
            fontSize: '0.8125rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: { '&.MuiTableRow-hover:hover': { backgroundColor: withAlpha(UI_COLORS.softAccent, 0.6) } },
        },
      },
      MuiTablePagination: {
        styleOverrides: {
          root: {
            color: UI_COLORS.textLabel,
            // The rows-per-page select has no border, so give keyboard focus the shared ring.
            '& .MuiTablePagination-select:focus-visible': { outline: FOCUS_RING, outlineOffset: 2 },
          },
        },
      },
      MuiDialog: {
        styleOverrides: { paper: { borderRadius: 20 } },
      },
      MuiDialogTitle: {
        styleOverrides: { root: { fontWeight: 800, color: UI_COLORS.text } },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: { height: 3, borderRadius: 3, backgroundColor: UI_COLORS.accent },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 700,
            minHeight: 44,
            color: UI_COLORS.textMuted,
            '&.Mui-selected': { color: UI_COLORS.primary },
            // Inset ring: the scrollable Tabs container clips anything drawn outside the tab.
            '&.Mui-focusVisible': { outlineOffset: -2 },
          },
        },
      },
      MuiChip: {
        styleOverrides: { root: { fontWeight: 700, borderRadius: 10 } },
      },
      MuiAlert: {
        styleOverrides: { root: { borderRadius: CONTROL_RADIUS, alignItems: 'center' } },
      },
      MuiSkeleton: {
        defaultProps: { animation: 'wave' },
        styleOverrides: { root: { backgroundColor: withAlpha(UI_COLORS.primary, 0.09) } },
      },
      MuiCircularProgress: {
        defaultProps: { color: 'primary' },
      },
      MuiTooltip: {
        styleOverrides: { tooltip: { backgroundColor: UI_COLORS.sidebar, fontFamily: FONT_FAMILY } },
      },
      MuiDrawer: {
        styleOverrides: { paper: { border: 0 } },
      },
    },
  },
  // Localised strings for built-in components (pagination, aria labels, etc.).
  language === 'ar' ? arSA : enUS,
  )
}