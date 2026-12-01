import { useSession } from '../../app/providers/session.ts'

export function useProviderAccountId() {
  const session = useSession()
  return session.status === 'authenticated' && session.user.role === 'provider' ? session.user.id : ''
}
