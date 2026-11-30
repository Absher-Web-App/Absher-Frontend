import { createTheme } from '@mui/material/styles'

export const SIDEBAR_WIDTH = { md: 220, lg: 248 } as const
export const HEADER_HEIGHT = 72
export const SIDEBAR_BG = '#47489A'

const FONT_FAMILY =
  '"Nunito Variable", "Nunito", "Noto Sans Arabic Variable", "Noto Sans Arabic", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const CARD_RADIUS = 18
const CONTROL_RADIUS = 12
const CARD_SHADOW = '0 6px 24px rgba(48, 56, 110, 0.07)'

export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: {
      main: '#5256A4',
      light: '#7A7EC7',
      dark: '#3D4088',
      contrastText: '#FFFFFF',
    },
    success: { main: '#2E9E44' },
    warning: { main: '#D98A12' },
    error: { main: '#D64560' },
    info: { main: '#2F7DD1' },
    background: { default: '#EEF2F9', paper: '#FFFFFF' },
    text: { primary: '#1D2347', secondary: '#667094' },
    divider: '#E3E8F3',
  },
  shape: { borderRadius: CONTROL_RADIUS },
  typography: {
    fontFamily: FONT_FAMILY,
    h1: { fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.25 },
    h2: { fontSize: '1.375rem', fontWeight: 800, lineHeight: 1.3 },
    h3: { fontSize: '1.125rem', fontWeight: 700, lineHeight: 1.35 },
    h4: { fontSize: '1rem', fontWeight: 700 },
    subtitle1: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { borderRadius: CARD_RADIUS, boxShadow: CARD_SHADOW },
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
        },
        sizeSmall: { minHeight: 34, padding: '4px 12px' },
        sizeLarge: { minHeight: 48 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: CONTROL_RADIUS, backgroundColor: '#FFFFFF' },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: '#E3E8F3', padding: '14px 16px' },
        head: {
          backgroundColor: '#F6F8FD',
          color: '#667094',
          fontSize: '0.8125rem',
          fontWeight: 700,
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 20 } },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontWeight: 800 } },
    },
    MuiTabs: {
      styleOverrides: { indicator: { height: 3, borderRadius: 3 } },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 700, minHeight: 44 },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontWeight: 700, borderRadius: 10 } },
    },
    MuiSkeleton: {
      defaultProps: { animation: 'wave' },
      styleOverrides: { root: { backgroundColor: 'rgba(82, 86, 164, 0.09)' } },
    },
    MuiDrawer: {
      styleOverrides: { paper: { border: 0 } },
    },
  },
})
