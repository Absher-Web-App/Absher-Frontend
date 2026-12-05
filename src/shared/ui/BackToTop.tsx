import { useEffect, useState } from 'react'
import { useLang } from '../i18n/i18n'
import './backToTop.css'

/** How far the page must scroll before the button appears, in pixels. */
const showAfter = 500

/** A floating arrow that glides back to the top of the page once the user has scrolled down. */
export function BackToTop() {
  const { tr } = useLang()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const update = () => setVisible(window.scrollY > showAfter)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  function scrollUp() {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      className="back-to-top"
      data-visible={visible || undefined}
      aria-label={tr('العودة إلى أعلى الصفحة', 'Back to top')}
      title={tr('العودة إلى أعلى الصفحة', 'Back to top')}
      // Hidden buttons stay out of the tab order.
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible || undefined}
      onClick={scrollUp}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5m-6 6 6-6 6 6" />
      </svg>
    </button>
  )
}
