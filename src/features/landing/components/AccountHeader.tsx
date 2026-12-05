import { useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import logoImage from '../../../assets/client/logo.webp'
import { NotificationsBell } from '../../notifications/NotificationsBell'
import { AccountDrawer, type AccountSummary } from './AccountDrawer'
import { MenuIcon } from './LandingIcons'
import { ProfileMenu, type ProfileMenuLinks } from './ProfileMenu'
import { ScrollRider } from './ScrollRider'
import { useLang } from '../../../shared/i18n/i18n'
import './AccountHeader.css'

export type AccountNavItem = { to: string; label: string; end: boolean; icon: ReactNode }

/** Header for signed-in users (clients and providers). Reuses the landing header layout and styles. */
export function AccountHeader({ id, label, items, profileLinks, summary }: {
  id: string
  label: string
  items: AccountNavItem[]
  profileLinks: ProfileMenuLinks
  summary: AccountSummary
}) {
  const { tr } = useLang()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="landing-header landing-container">
      <Link className="landing-logo" to="/" aria-label={tr('أبشر - الرئيسية', 'Absher - Home')}>
        <img src={logoImage} alt="" width={117} height={56} decoding="async" />
      </Link>

      <button
        className="landing-menu-button"
        type="button"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? `${id}-drawer` : undefined}
        aria-haspopup="dialog"
        aria-label={menuOpen ? tr('إغلاق القائمة', 'Close menu') : tr('فتح القائمة', 'Open menu')}
        onClick={() => setMenuOpen(open => !open)}
      >
        <MenuIcon open={menuOpen} />
      </button>

      <div id={id} className="landing-nav-panel account-nav-panel">
        <nav aria-label={label}>
          <ul className="landing-nav">
            {items.map(item => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={closeMenu}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="landing-header-actions">
          <NotificationsBell />
          <ProfileMenu links={profileLinks} onNavigate={closeMenu} />
        </div>
      </div>
      {menuOpen && <AccountDrawer id={`${id}-drawer`} label={label} items={items} links={profileLinks}
        summary={summary} onClose={closeMenu} />}
      <ScrollRider />
    </header>
  )
}
