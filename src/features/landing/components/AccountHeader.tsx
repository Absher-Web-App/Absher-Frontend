import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import logoImage from '../../../assets/client/logo.webp'
import { signOut } from '../../auth/session'
import { ChatNavLink } from '../../chat/components/ChatLinks'
import { NotificationsBell } from '../../notifications/NotificationsBell'
import { MenuIcon } from './LandingIcons'
import { ScrollRider } from './ScrollRider'

export type AccountNavItem = { to: string; label: string; end: boolean }

/** Header for signed-in users (clients and providers). Reuses the landing header layout and styles. */
export function AccountHeader({ id, label, items }: { id: string; label: string; items: AccountNavItem[] }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  function confirmSignOut() {
    if (window.confirm('هل تريد تسجيل الخروج؟')) void signOut()
  }

  return (
    <header className="landing-header landing-container">
      <Link className="landing-logo" to="/" aria-label="أبشر - الرئيسية">
        <img src={logoImage} alt="" width={117} height={56} />
      </Link>

      <button
        className="landing-menu-button"
        type="button"
        aria-expanded={menuOpen}
        aria-controls={id}
        aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
        onClick={() => setMenuOpen(open => !open)}
      >
        <MenuIcon open={menuOpen} />
      </button>

      <div id={id} className="landing-nav-panel" data-open={menuOpen || undefined}>
        <nav aria-label={label}>
          <ul className="landing-nav">
            {items.map(item => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={closeMenu}>{item.label}</NavLink>
              </li>
            ))}
            <ChatNavLink onNavigate={closeMenu} />
          </ul>
        </nav>
        <div className="landing-header-actions">
          <NotificationsBell />
          <button type="button" className="landing-button landing-button-navy" onClick={confirmSignOut}>
            تسجيل الخروج
          </button>
        </div>
      </div>
      <ScrollRider />
    </header>
  )
}
