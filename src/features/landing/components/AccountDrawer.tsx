import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import type { AccountNavItem } from './AccountHeader'
import { LogoutIcon, UserIcon, WalletIcon, type ProfileMenuLinks } from './ProfileMenu'
import { SignOutDialog } from './SignOutDialog'
import { useLang } from '../../../shared/i18n/i18n'
import { LanguageSwitch } from '../../../shared/i18n/LanguageSwitch'
import './AccountDrawer.css'

export type AccountSummary = { name?: string; avatarUrl?: string | null; roleLabel: string }

function Avatar({ summary }: { summary: AccountSummary }) {
  const initial = summary.name?.trim().charAt(0)
  return summary.avatarUrl
    ? <img className="account-drawer-avatar" src={summary.avatarUrl} alt="" width={64} height={64} decoding="async" />
    : <span className="account-drawer-avatar" aria-hidden="true">{initial || <UserIcon size={30} />}</span>
}

/** Side drawer opened by the hamburger on small screens: account at the top, then the menu. */
export function AccountDrawer({ id, label, items, links, summary, onClose }: {
  id: string
  label: string
  items: AccountNavItem[]
  links: ProfileMenuLinks
  summary: AccountSummary
  onClose: () => void
}) {
  const { tr } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const element = dialog.current
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut it at once.
    if (!element || element.open) return
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  }, [])

  const item = (to: string, text: string, icon: ReactNode, end = true) => (
    <li key={to}>
      <NavLink to={to} end={end} onClick={onClose}>{icon}{text}</NavLink>
    </li>
  )

  return (
    <dialog ref={dialog} id={id} className="account-drawer" aria-label={label}
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="account-drawer-inner">
        {links.profile ? (
          <Link className="account-drawer-head" to={links.profile} onClick={onClose}>
            <Avatar summary={summary} />
            <strong>{summary.name || tr('حسابي', 'My account')}</strong>
            <span>{summary.roleLabel}</span>
          </Link>
        ) : (
          <div className="account-drawer-head">
            <Avatar summary={summary} />
            <strong>{summary.name || tr('حسابي', 'My account')}</strong>
            <span>{summary.roleLabel}</span>
          </div>
        )}

        <nav aria-label={label}>
          {links.profile && (
            <ul className="account-drawer-list account-drawer-section">
              {item(links.profile, tr('الملف الشخصي', 'Profile'), <UserIcon size={22} />)}
            </ul>
          )}
          <ul className="account-drawer-list account-drawer-section">
            {items.map(nav => item(nav.to, nav.label, nav.icon, nav.end))}
            {item(links.wallet, tr('المحفظة', 'Wallet'), <WalletIcon />, false)}
          </ul>
        </nav>

        <div className="account-drawer-foot">
          <LanguageSwitch variant="drawer" />
          <button type="button" className="account-drawer-logout" onClick={() => setConfirming(true)}>
            <LogoutIcon />{tr('تسجيل الخروج', 'Sign out')}
          </button>
          <small>{tr('أبشر', 'Absher')}</small>
        </div>
      </div>
      {/* Stacks above the drawer; cancelling returns to the drawer. */}
      {confirming && <SignOutDialog onClose={() => setConfirming(false)} />}
    </dialog>
  )
}
