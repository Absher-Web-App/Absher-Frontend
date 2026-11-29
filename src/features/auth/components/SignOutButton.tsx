import { signOut } from '../session'

export function SignOutButton() {
  function confirmSignOut() {
    if (window.confirm('Are you sure you want to log out?')) {
      void signOut()
    }
  }

  return <button type="button" onClick={confirmSignOut}>Log out</button>
}
