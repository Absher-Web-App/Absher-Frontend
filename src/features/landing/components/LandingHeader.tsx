import { useState } from 'react'
import { Link } from 'react-router'
import logoImage from '../../../assets/auth/logo.png'
import { landingLinks, navSections } from '../landingContent'
import { MenuIcon } from './LandingIcons'

/** `sectionBase` prefixes the section links when the header sits on another page, e.g. "/". */
export function LandingHeader({ sectionBase = '' }: { sectionBase?: string }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="landing-header landing-container">
      <a className="landing-logo" href={sectionBase ? '/' : '#top'} aria-label="أبشر - الرئيسية">
        <img src={logoImage} alt="" width={117} height={56} />
      </a>

      <button
        className="landing-menu-button"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="landing-nav"
        aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
        onClick={() => setMenuOpen(open => !open)}
      >
        <MenuIcon open={menuOpen} />
      </button>

      <div id="landing-nav" className="landing-nav-panel" data-open={menuOpen || undefined}>
        <nav aria-label="أقسام الصفحة">
          <ul className="landing-nav">
            {navSections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`${sectionBase}#${section.id}`}
                  aria-current={index === 0 && !sectionBase ? 'location' : undefined}
                  onClick={closeMenu}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="landing-header-actions">
          <Link className="landing-button landing-button-navy" to={landingLinks.requestService}>اطلب خدمة</Link>
          <Link className="landing-button landing-button-green landing-join-provider" to={landingLinks.joinAsProvider}>انضم كمزود خدمة</Link>
        </div>
      </div>
    </header>
  )
}
