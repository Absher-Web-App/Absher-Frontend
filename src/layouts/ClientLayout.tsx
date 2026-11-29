import { Link, Outlet } from 'react-router'
import { SignOutButton } from '../features/auth/components/SignOutButton'

export function ClientLayout() {
  return (
    <>
      <nav aria-label="Client navigation">
        <ul>
          <li><Link to="/">Home</Link></li>
          <li><Link to="/client/posts">My Posts</Link></li>
          <li><Link to="/client/posts/new">Create Post</Link></li>
          <li><Link to="/client/payments">Payment History</Link></li>
          <li><SignOutButton /></li>
        </ul>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  )
}
