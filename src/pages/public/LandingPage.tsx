import { Link } from 'react-router'
import { appConfig } from '../../app/config'
import { useSession } from '../../app/providers/session'
import { Categories } from '../../features/categories/components/Categories'

export function LandingPage() {
  const session = useSession()

  return (
    <>
      <h1>{appConfig.appName}</h1>
      {session.status === 'authenticated' && session.user.role === 'client' && (
        <Link to="/client">Go to My Posts</Link>
      )}
      <h2>Service categories</h2>
      <Categories />
    </>
  )
}
