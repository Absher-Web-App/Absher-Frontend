import { Link, Outlet } from 'react-router'
import { SignOutButton } from '../features/auth/components/SignOutButton'
import { ChatNavLink } from '../features/chat/components/ChatLinks'
import { NotificationsBell } from '../features/notifications/NotificationsBell'

export function ClientLayout() {
  return (
    <>
      <nav aria-label="Client navigation">
        <ul>
          <li><Link to="/">Home</Link></li>
          <li><Link to="/client/posts">My Posts</Link></li>
          <li><Link to="/client/posts/new">Create Post</Link></li>
          <li><Link to="/client/payments">Payment History</Link></li>
          <ChatNavLink />
          <li><SignOutButton /></li>
        </ul>
        <NotificationsBell />
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  )
}
