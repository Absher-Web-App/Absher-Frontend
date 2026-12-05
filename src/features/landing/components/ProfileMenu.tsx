import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { SignOutDialog } from './SignOutDialog'
import { useLang } from '../../../shared/i18n/i18n'
import './ProfileMenu.css'

export type ProfileMenuLinks = { wallet: string; profile?: string }

function MenuIcon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const UserIcon = ({ size }: { size?: number }) => (
  <MenuIcon size={size}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></MenuIcon>
)
export const WalletIcon = () => (
  <MenuIcon><path d="M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12" /><path d="M16 13.5h2" /></MenuIcon>
)
export const LogoutIcon = () => (
  <MenuIcon><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5" /><path d="M5 12h11" /></MenuIcon>
)

/** Profile icon in the account header; opens a menu with wallet, profile and sign out. */
export function ProfileMenu({ links, onNavigate }: { links: ProfileMenuLinks; onNavigate?: () => void }) {
  const { tr } = useLang()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  function close(focusTrigger = false) {
    setOpen(false)
    if (focusTrigger) trigger.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    function dismissOutside(event: MouseEvent) {
      if (container.current && !event.composedPath().includes(container.current)) setOpen(false)
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('click', dismissOutside, true)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('click', dismissOutside, true)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [open])

  function navigate() {
    close()
    onNavigate?.()
  }

  function confirmSignOut() {
    close()
    setConfirming(true)
  }

  return (
    <div className="profile-menu" ref={container}>
      <button ref={trigger} type="button" className="profile-menu-trigger" aria-label={tr('الحساب', 'Account')}
        aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
        onClick={() => (open ? close(true) : setOpen(true))}>
        <UserIcon size={22} />
      </button>
      {open && (
        <ul id={menuId} className="profile-menu-panel" role="menu" aria-label={tr('الحساب', 'Account')}>
          <li role="none">
            <Link role="menuitem" to={links.wallet} onClick={navigate}><WalletIcon />{tr('المحفظة', 'Wallet')}</Link>
          </li>
          {links.profile && (
            <li role="none">
              <Link role="menuitem" to={links.profile} onClick={navigate}><UserIcon />{tr('الملف الشخصي', 'Profile')}</Link>
            </li>
          )}
          <li role="none" className="profile-menu-separator">
            <button role="menuitem" type="button" className="profile-menu-logout" onClick={confirmSignOut}>
              <LogoutIcon />{tr('تسجيل الخروج', 'Sign out')}
            </button>
          </li>
        </ul>
      )}
      {confirming && <SignOutDialog onClose={() => {
        setConfirming(false)
        trigger.current?.focus()
      }} />}
    </div>
  )
}
