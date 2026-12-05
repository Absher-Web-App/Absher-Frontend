import { useLang } from '../../../shared/i18n/i18n'
import { signOut } from '../session'

export function SignOutButton() {
  const { tr } = useLang()
  function confirmSignOut() {
    if (window.confirm(tr('هل أنت متأكد أنك تريد تسجيل الخروج؟', 'Are you sure you want to sign out?'))) {
      void signOut()
    }
  }

  return <button type="button" onClick={confirmSignOut}>{tr('تسجيل الخروج', 'Sign out')}</button>
}
