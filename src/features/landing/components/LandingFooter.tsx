import type { ReactNode } from 'react'
import { Link } from 'react-router'
import logoLightImage from '../../../assets/landing/logo-light.png'
import { footerColumns } from '../landingContent'
import { FacebookIcon, GlobeIcon, InstagramIcon, MailIcon, YoutubeIcon } from './LandingIcons'

// Social accounts are not set up yet; add an href to make an icon a link.
const socialLinks = [
  { label: 'البريد الإلكتروني', icon: <MailIcon />, href: undefined },
  { label: 'يوتيوب', icon: <YoutubeIcon />, href: undefined },
  { label: 'فيسبوك', icon: <FacebookIcon />, href: undefined },
  { label: 'إنستغرام', icon: <InstagramIcon />, href: undefined },
] satisfies { label: string; icon: ReactNode; href?: string }[]

/** `sectionBase` prefixes the in-page section links when the footer sits on another page, e.g. "/". */
export function LandingFooter({ sectionBase = '' }: { sectionBase?: string }) {
  return (
    <footer className="landing-footer">
      <div className="landing-container landing-footer-inner">
        <div className="landing-footer-brand">
          <img src={logoLightImage} alt="أبشر" width={200} height={95} loading="lazy" decoding="async" />
          <p>مهامك علينا، ووقتك لك</p>
          <span className="landing-language">
            <GlobeIcon />
            العربية
          </span>
          <ul className="landing-social">
            {socialLinks.map(({ label, icon, href }) => (
              <li key={label}>
                {href ? (
                  <a href={href} aria-label={label} target="_blank" rel="noreferrer">{icon}</a>
                ) : (
                  <span title={label}>{icon}</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {footerColumns.map(column => (
          <div key={column.title} className="landing-footer-column">
            <h2>{column.title}</h2>
            <ul>
              {column.links.map(link => (
                <li key={link.label}>
                  {!link.href ? (
                    <span>{link.label}</span>
                  ) : link.href.startsWith('#') ? (
                    <a href={sectionBase + link.href}>{link.label}</a>
                  ) : (
                    <Link to={link.href}>{link.label}</Link>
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
