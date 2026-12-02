/**
 * Color single source of truth. It has two separate sets:
 *
 *  - BRAND / GRADIENTS: the official Absher identity colors, kept exactly as published.
 *    They are reference definitions only and are NOT used by any dashboard element.
 *  - UI_COLORS: the only colors the dashboard interface may use (theme, charts, chips, sidebar, pages).
 *
 * `applyBrandCssVariables()` publishes both sets as CSS custom properties on :root (see main.tsx), and the MUI
 * theme reads the very same constants, so CSS variables and the theme can never disagree.
 * Do not hardcode hex values anywhere else.
 */
export const BRAND = {
  /** Midnight Navy, 35% */
  navy: '#051628',
  /** Slate Teal, 30% */
  teal: '#1F424E',
  /** Emerald Green, 10% */
  emerald: '#378E5B',
  /** Meadow Green, 10% */
  meadow: '#85DD6F',
  /** Lime Green, 15% */
  lime: '#A6E66B',
} as const

/**
 * Extended brand palette. Same rules as BRAND: reference definitions, not used by dashboard elements
 * (use UI_COLORS for those). Values are exactly as supplied.
 */
export const BRAND_PALETTE = {
  /** Colors marked "primary": the dark navy-blue family. */
  primary: {
    /** Midnight Navy (same as BRAND.navy) */
    navy: '#051628',
    /** Deep Ink */
    ink: '#041220',
    /** Deep Blue */
    blue: '#123D66',
    /** Bright Blue */
    blueLight: '#28649B',
  },
  /** Darkest shade, for the deepest backgrounds. */
  dark: '#030D18',
  /** Green / lime family. */
  green: {
    /** Lime Green (same as BRAND.lime) */
    lime: '#A6E66B',
    /** Light Lime */
    limeLight: '#B8EB89',
    /** Pale Lime */
    limePale: '#CAF0A6',
    /** Moss Green */
    moss: '#85B856',
  },
} as const

/** Official brand gradients. Reference only: the dashboard UI does not use gradients. */
export const GRADIENTS = {
  background: `linear-gradient(160deg, ${BRAND.navy} 0%, ${BRAND.teal} 100%)`,
  brand: `linear-gradient(135deg, ${BRAND.emerald} 0%, ${BRAND.meadow} 55%, ${BRAND.lime} 100%)`,
} as const

/** Dashboard interface colors (approved dashboard palette). Flat colors only, no gradients. */
export const UI_COLORS = {
  /** Sidebar and top circles: a fixed solid color. */
  sidebar: '#051628',
  /** Active navigation item inside the sidebar. */
  sidebarActive: '#1F424E',
  /** Text and icons placed on the sidebar. */
  onSidebar: '#FFFFFF',
  /** Page canvas, so the white cards stand out. */
  background: '#EDF3F0',
  /** Cards, dialogs, inputs. */
  card: '#FFFFFF',
  /** Primary actions: login / save (white text on it is 5.8:1). */
  primary: '#2C7249',
  /** Hover / pressed state of Primary, and the bottom circle. */
  primaryDark: '#215537',
  /** Accent: active tab line and active icons. Not used for body text (4.05:1 on white). */
  accent: '#378E5B',
  /** Badge background (active / verified). Use it at 35-40% opacity over white, see `softAccent`. */
  badge: '#B9D7C6',
  /** `badge` at 40% over white: selected and hovered surfaces, table header, success badge background. */
  softAccent: '#E3EFE8',
  /** Headings and user names (highest contrast on white). */
  text: '#041220',
  /** Secondary text: descriptions, emails. */
  textMuted: '#4C6871',
  /** Dim text and labels: field labels, secondary data. */
  textLabel: '#69737E',
  /** Field borders and dividers. */
  divider: '#B1BDC1',
  /** Neutral slate used for informational states and one chart series. */
  info: '#4C6871',
  /** Warning and error signals (the palette has no red or amber). */
  warning: '#B45F06',
  error: '#C0392B',
} as const

export const FONT_FAMILY = 'Cairo, system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif'

function channels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

/** `#RRGGBB` + alpha -> `rgba(...)`. */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = channels(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Colors for data visualisation. Uses UI_COLORS only. */
export const CHART_COLORS = {
  open: UI_COLORS.accent,
  active: UI_COLORS.info,
  completed: UI_COLORS.primary,
  cancelled: UI_COLORS.error,
  clients: UI_COLORS.primary,
  providers: UI_COLORS.accent,
} as const

export function brandCssVariables(): Record<string, string> {
  return {
    // Official identity (reference only)
    '--absher-brand-navy': BRAND.navy,
    '--absher-brand-teal': BRAND.teal,
    '--absher-brand-emerald': BRAND.emerald,
    '--absher-brand-meadow': BRAND.meadow,
    '--absher-brand-lime': BRAND.lime,
    '--absher-palette-primary-navy': BRAND_PALETTE.primary.navy,
    '--absher-palette-primary-ink': BRAND_PALETTE.primary.ink,
    '--absher-palette-primary-blue': BRAND_PALETTE.primary.blue,
    '--absher-palette-primary-blue-light': BRAND_PALETTE.primary.blueLight,
    '--absher-palette-dark': BRAND_PALETTE.dark,
    '--absher-palette-green-lime': BRAND_PALETTE.green.lime,
    '--absher-palette-green-lime-light': BRAND_PALETTE.green.limeLight,
    '--absher-palette-green-lime-pale': BRAND_PALETTE.green.limePale,
    '--absher-palette-green-moss': BRAND_PALETTE.green.moss,
    '--absher-brand-gradient-background': GRADIENTS.background,
    '--absher-brand-gradient': GRADIENTS.brand,
    // Dashboard interface
    '--ui-sidebar': UI_COLORS.sidebar,
    '--ui-sidebar-active': UI_COLORS.sidebarActive,
    '--ui-on-sidebar': UI_COLORS.onSidebar,
    '--ui-background': UI_COLORS.background,
    '--ui-card': UI_COLORS.card,
    '--ui-primary': UI_COLORS.primary,
    '--ui-primary-dark': UI_COLORS.primaryDark,
    '--ui-accent': UI_COLORS.accent,
    '--ui-badge': UI_COLORS.badge,
    '--ui-soft-accent': UI_COLORS.softAccent,
    '--ui-text': UI_COLORS.text,
    '--ui-text-muted': UI_COLORS.textMuted,
    '--ui-text-label': UI_COLORS.textLabel,
    '--ui-divider': UI_COLORS.divider,
    '--ui-info': UI_COLORS.info,
    '--ui-warning': UI_COLORS.warning,
    '--ui-error': UI_COLORS.error,
    '--absher-font-family': FONT_FAMILY,
  }
}

/** Publishes the colors and font as CSS variables on :root. Call once before rendering. */
export function applyBrandCssVariables(): void {
  const root = document.documentElement
  for (const [name, value] of Object.entries(brandCssVariables())) root.style.setProperty(name, value)
}