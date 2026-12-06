import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import type { ReactNode } from 'react'
import rtlPlugin from 'stylis-plugin-rtl'
import { prefixer } from 'stylis'
import { useLanguage } from '../i18n/useLanguage'

/**
 * Emotion cache that mirrors every style (margin-left -> margin-right, text-align, border radius ...).
 * Components keep being written in the usual physical way and render correctly in RTL.
 * Required by MUI for RTL support together with `direction: 'rtl'` in the theme.
 */
const rtlCache = createCache({ key: 'absher-rtl', stylisPlugins: [prefixer, rtlPlugin] })

/** Same styles without mirroring, used for English (LTR). It needs its own key so the two caches never share class names. */
const ltrCache = createCache({ key: 'absher-ltr', stylisPlugins: [prefixer] })

/** Picks the Emotion cache that matches the active language direction. */
export function RtlProvider({ children }: { children: ReactNode }) {
  const { isRtl } = useLanguage()
  return <CacheProvider value={isRtl ? rtlCache : ltrCache}>{children}</CacheProvider>
}
