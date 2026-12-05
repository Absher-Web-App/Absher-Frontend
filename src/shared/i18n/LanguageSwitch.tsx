import { setLang, useLang } from './i18n'
import './LanguageSwitch.css'

const GlobeIcon = () => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
  </svg>
)

/**
 * Switches between Arabic and English. It names the other language in that language,
 * so a reader who cannot read the current one still finds it.
 */
export function LanguageSwitch({ variant = 'header', className = '' }: { variant?: 'header' | 'footer' | 'drawer'; className?: string }) {
  const { lang } = useLang()
  const next = lang === 'ar' ? 'en' : 'ar'
  return (
    <button type="button" className={`language-switch language-switch--${variant} ${className}`.trim()}
      lang={next} onClick={() => setLang(next)}
      aria-label={next === 'en' ? 'English – switch the site to English' : 'العربية – عرض الموقع بالعربية'}>
      <GlobeIcon />
      <span>{next === 'en' ? 'English' : 'العربية'}</span>
    </button>
  )
}
