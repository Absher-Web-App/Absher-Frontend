import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import type { ReactNode } from 'react'
import rtlPlugin from 'stylis-plugin-rtl'
import { prefixer } from 'stylis'

/**
 * Emotion cache that mirrors every style (margin-left -> margin-right, text-align, border radius ...).
 * Components keep being written in the usual physical way and render correctly in RTL.
 * Required by MUI for RTL support together with `direction: 'rtl'` in the theme.
 */
const rtlCache = createCache({ key: 'absher-rtl', stylisPlugins: [prefixer, rtlPlugin] })

export function RtlProvider({ children }: { children: ReactNode }) {
  return <CacheProvider value={rtlCache}>{children}</CacheProvider>
}
