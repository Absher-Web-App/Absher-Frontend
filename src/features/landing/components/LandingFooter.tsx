import type { ReactNode } from 'react'
import { Link } from 'react-router'
import logoLightImage from '../../../assets/landing/logo-light.webp'
import { footerColumns } from '../landingContent'
import { LanguageSwitch } from '../../../shared/i18n/LanguageSwitch'
import { useLang, type Text } from '../../../shared/i18n/i18n'
import { FacebookIcon, InstagramIcon, MailIcon, YoutubeIcon } from './LandingIcons'

// Social accounts are not set up yet; add an href to make an icon a link.
const socialLinks = [
  { id: 'mail', label: { ar: 'البريد الإلكتروني', en: 'Email' }, icon: <MailIcon />, href: undefined },
  { id: 'youtube', label: { ar: 'يوتيوب', en: 'YouTube' }, icon: <YoutubeIcon />, href: undefined },
  { id: 'facebook', label: { ar: 'فيسبوك', en: 'Facebook' }, icon: <FacebookIcon />, href: undefined },
  { id: 'instagram', label: { ar: 'إنستغرام', en: 'Instagram' }, icon: <InstagramIcon />, href: undefined },
] satisfies { id: string; label: Text; icon: ReactNode; href?: string }[]

/** Site footer. Its section links lead to the landing page, which scrolls to them. */
export function LandingFooter() {
  const { t, tr } = useLang()
  return (
    <footer className="landing-footer">
      <div className="landing-container landing-footer-inner">
        <div className="landing-footer-brand">
          <img src={logoLightImage} alt={tr('أبشر', 'Absher')} width={200} height={95} loading="lazy" decoding="async" />
          <p>{tr('مهامك علينا، ووقتك لك', 'Your tasks are on us, your time is yours')}</p>
          <LanguageSwitch variant="footer" className="landing-language" />
          <ul className="landing-social">
            {socialLinks.map(({ id, label, icon, href }) => (
              <li key={id}>
                {href ? (
                  <a href={href} aria-label={t(label)} target="_blank" rel="noreferrer">{icon}</a>
                ) : (
                  <span title={t(label)}>{icon}</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {footerColumns.map(column => (
          <div key={column.title.ar} className="landing-footer-column">
            <h2>{t(column.title)}</h2>
            <ul>
              {column.links.map(link => (
                <li key={link.label.ar}>
                  {!link.href ? (
                    <span>{t(link.label)}</span>
                  ) : link.href.startsWith('#') ? (
                    <Link to={{ pathname: '/', hash: link.href }}>{t(link.label)}</Link>
                  ) : (
                    <Link to={link.href}>{t(link.label)}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
