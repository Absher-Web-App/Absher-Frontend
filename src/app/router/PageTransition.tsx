import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router'

/** Service tabs swap content in place, so all of /services/* counts as one page. */
function pageKey(pathname: string) {
  return pathname.startsWith('/services/') ? '/services' : pathname
}

/**
 * Fades each new page in and starts it at the top. Uses the Web Animations API so
 * nothing remounts, and skips the first render and any link to a #section.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation()
  const key = pageKey(pathname)
  const ref = useRef<HTMLDivElement>(null)
  const previous = useRef(key)

  useLayoutEffect(() => {
    if (previous.current === key) return
    previous.current = key
    if (!hash && typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'instant' })

    const element = ref.current
    if (!element || typeof element.animate !== 'function') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    element.animate(
      [
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
    )
  }, [key, hash])

  return <div ref={ref}>{children}</div>
}
