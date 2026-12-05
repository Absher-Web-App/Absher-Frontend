import { useEffect, useRef, useState } from 'react'
import { signOut } from '../../auth/session'
import { useLang } from '../../../shared/i18n/i18n'
import './SignOutDialog.css'

/** Branded confirmation shown before signing out (replaces window.confirm). */
export function SignOutDialog({ onClose }: { onClose: () => void }) {
  const { tr } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const element = dialog.current
    // No close() in a cleanup: StrictMode's dev remount would fire 'close' and shut it at once.
    if (!element || element.open) return
    if (typeof element.showModal === 'function') element.showModal()
    else element.setAttribute('open', '')
  }, [])

  function confirm() {
    setPending(true)
    void signOut()
  }

  return (
    <dialog ref={dialog} className="signout-dialog"
      aria-labelledby="signout-dialog-title" aria-describedby="signout-dialog-text"
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget && !pending) onClose() }}>
      <span className="signout-dialog-icon" aria-hidden="true">
        <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5" /><path d="M5 12h11" />
        </svg>
      </span>
      <h2 id="signout-dialog-title">{tr('تسجيل الخروج', 'Sign out')}</h2>
      <p id="signout-dialog-text">{tr('هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟', 'Are you sure you want to sign out of your account?')}</p>
      <div className="signout-dialog-actions">
        <button type="button" className="signout-dialog-confirm" disabled={pending} onClick={confirm}>
          {pending ? tr('جارٍ تسجيل الخروج…', 'Signing out…') : tr('تسجيل الخروج', 'Sign out')}
        </button>
        <button type="button" className="signout-dialog-cancel" disabled={pending} autoFocus onClick={onClose}>
          {tr('إلغاء', 'Cancel')}
        </button>
      </div>
    </dialog>
  )
}
